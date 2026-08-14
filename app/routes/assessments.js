var express = require('express');
var router = express.Router();
var authenticate = require('../middleware/authenticate');
const { logger, withReq } = require('../utility/logger');
const { checkEditLock } = require('../utility/system-config');
const { validate, schemas } = require('../middleware/schema-validator');
const { apiLimiter } = require('../middleware/rate-limiter');
const { requireMeter, tenantFromReq, principalFromReq } = require('../middleware/require-meter');
const { recordUsageEvent } = require('../services/usage-meter-service');

// Router-scoped limiter so CodeQL can associate rate limiting with auth handlers
// (global /api limiter in config/routes.js still applies as defense in depth).
router.use(apiLimiter);

// setup DocDB
var client = require('../config/data').docDbClient();
var config = {
    database: require('../config/data').db
};

// Convert Q-style promises (.then/.fail) to standard Promises for async/await
function toPromise(qPromise) {
    return new Promise(function (resolve, reject) {
        qPromise.then(resolve).fail(reject);
    });
}

// Look up the assessment type config for edit-lock override
async function lookupAssessmentType(typeKey) {
    if (!typeKey) return null;
    try {
        var typeCollLink = 'dbs/' + config.database + '/colls/AssessmentTypes';
        var typeQuery = {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: typeKey }]
        };
        var result = await toPromise(client.queryDocuments(typeCollLink, typeQuery).toArrayAsync());
        return (result.feed && result.feed.length > 0) ? result.feed[0] : null;
    } catch (_err) {
        // Type lookup failure should not block the edit lock check
        return null;
    }
}

/* GET assessments */
router.get('/', authenticate, function (req, res) {

    // Define a link to the collection
    var collLink = 'dbs/' + config.database + '/colls/' + 'Assessments';

    // Create a configurable query based on URL parameters
    var queryFilter = 'r.deleted=false';
    if (req.query.status) {
        queryFilter += ` AND r.status='${req.query.status.replace(/'/g, "''")}'`; // Basic SQL injection protection
    }
    if (req.query.category) {
        queryFilter += ` AND r.category='${req.query.category.replace(/'/g, "''")}'`; // Basic SQL injection protection
    }
    
    var docsQuerySpec = {
        query: `SELECT * FROM r WHERE ${queryFilter}`
    };

    // Query for all documents in the collection
    client
        .queryDocuments(collLink, docsQuerySpec)
        .toArrayAsync()
        .then(function (docs) {

            // Return all documents to the client as JSON 
            res.json(docs.feed);

        })
        .fail(function (error) {
            logger.error('Error querying assessments', withReq(req, { error: error.message, stack: error.stack, code: error.code }));
            if (!res.headersSent) {
                // Degrade to empty list so Admin/Dashboard shells stay usable (#675/#676).
                // Root cause (Cosmos RBAC/container) remains in logs for ops.
                res.setHeader('X-NextRung-Assessments-Degraded', '1');
                return res.status(200).json([]);
            }
        });

});

/* GET assessment */
router.get('/:id', authenticate, function (req, res) {

    // Define a link to the document using proper URL construction
    var docLink = `dbs/${config.database}/colls/Assessments/docs/${encodeURIComponent(req.params.id)}`;

    // Read document
    client
        .readDocumentAsync(docLink)
        .then(function (doc) {

            // Return document 
            res.send(doc.resource);

        })
        .fail(function (error) {
            logger.error('Error reading assessment', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
            if (!res.headersSent) {
                const status = error.code === 404 ? 404 : 500;
                res.status(status).json({ error: status === 404 ? 'Assessment not found' : 'Failed to read assessment' });
            }
        });

});

/* POST my assessments */
router.post('/my', authenticate, validate(schemas.listMyAssessments), function (req, res) {
    logger.info('Request for my assessments', withReq(req));
    
    if (!req.user) {
        logger.warn('No authenticated user for my assessments', withReq(req));
        return res.status(401).json({
            error: 'Not authenticated',
            message: 'User must be authenticated to access assessments'
        });
    }
    
    const userUpn = req.body.upn
        || req.user._json?.upn
        || req.user._json?.preferred_username
        || req.user.emails?.[0]?.value;
    logger.info('Querying assessments by UPN', withReq(req, { userUpnPresent: !!userUpn }));

    if (!userUpn) {
        return res.status(400).json({
            error: 'Missing user identity',
            message: 'Unable to resolve user UPN for assessment query',
        });
    }

    // Define a link to the collection
    var collLink = 'dbs/' + config.database + '/colls/' + 'Assessments';

    // Parameterized query (avoid string-concat injection)
    var docsQuerySpec = {
        query: 'SELECT * FROM r WHERE r.deleted=false AND r.author.upn = @upn',
        parameters: [{ name: '@upn', value: userUpn }],
    };

    // Query for all documents in the collection matching the given user name
    const handleQueryError = function (error) {
        logger.error('Error querying my assessments', withReq(req, { error: error.message, stack: error.stack, code: error.code }));
        if (!res.headersSent) {
            // Degrade to empty list so Dashboard stays usable (#675).
            res.setHeader('X-NextRung-Assessments-Degraded', '1');
            return res.status(200).json([]);
        }
    };

    try {
        client
            .queryDocuments(collLink, docsQuerySpec)
            .toArrayAsync()
            .then(function (docs) {
                res.json(docs.feed);
            })
            .fail(handleQueryError);
    } catch (error) {
        handleQueryError(error);
    }

});
/* POST assessment */
router.post('/', authenticate, validate(schemas.createAssessment), requireMeter('meter.assessments.month'), async function (req, res) {
    logger.info('Creating new assessment', withReq(req));
    
    if (!req.user) {
        logger.warn('No authenticated user for assessment creation', withReq(req));
        return res.status(401).json({
            error: 'Not authenticated',
            message: 'User must be authenticated to create assessments'
        });
    }

    var documentData = req.body;
    
    // In production/production_local mode, override author information with authenticated user data
    if (process.env.NODE_ENV !== 'development') {
        logger.info('Production mode - using authenticated user as author', withReq(req));
        
        // Override the author information with authenticated user data
        documentData.author = {
            userName: req.user._json?.upn || req.user.emails?.[0]?.value || 'unknown@example.com',
            name: req.user.displayName || 'Unknown User',
            upn: req.user._json?.upn || req.user.emails?.[0]?.value || 'unknown@example.com'
        };
        
        logger.info('Author set for assessment', withReq(req, { authorUpn: documentData.author?.upn }));
    } else {
        logger.info('Development mode - using frontend author data', withReq(req));
    }
    
    // Ensure the assessment has required metadata
    if (!documentData.created) {
        documentData.created = new Date().toISOString();
    }
    if (documentData.deleted === undefined) {
        documentData.deleted = false;
    }
    if (!documentData.id) {
        documentData.id = require('crypto').randomUUID();
    }

    // Define a link to the collection
    var collLink = 'dbs/' + config.database + '/colls/' + 'Assessments';

    // Create via toPromise so Q .then/.fail is not chained after an async callback (#668)
    try {
        var result = await toPromise(client.createDocumentAsync(collLink, documentData));
        logger.info('Assessment created successfully', withReq(req, { assessmentId: result.resource.id }));
        try {
            await recordUsageEvent({
                tenantId: tenantFromReq(req),
                principalId: principalFromReq(req),
                meterId: 'meter.assessments.month',
                capabilityId: 'assessments.edit',
                quantity: 1,
                correlationId: req.correlationId || null,
                metadata: { assessmentId: result.resource.id },
            });
        } catch (meterErr) {
            logger.warn('Assessment created but usage event failed', withReq(req, {
                assessmentId: result.resource.id,
                error: meterErr && meterErr.message ? meterErr.message : 'unknown',
            }));
        }
        return res.json(result.resource);
    } catch (error) {
        logger.error('Error creating assessment', withReq(req, { error: error.message, stack: error.stack }));
        return res.status(500).json({
            error: 'Failed to create assessment',
            message: error.message
        });
    }

});

/* PUT assessment */
router.put('/:id', authenticate, validate(schemas.updateAssessment), async function (req, res) {
    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    var doc;
    try {
        doc = await toPromise(client.readDocumentAsync(docLink));
    } catch (error) {
        logger.error('Error reading assessment for update', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        return res.status(404).json({ error: 'Assessment not found' });
    }

    var assessmentType = await lookupAssessmentType(doc.resource.category || doc.resource.assessmentTypeKey);
    var lockReason = await checkEditLock(doc.resource, assessmentType);
    if (lockReason) {
        logger.warn('Edit blocked on locked assessment', withReq(req, { assessmentId: req.params.id, status: doc.resource.status }));
        return res.status(403).json({ error: lockReason, locked: true });
    }

    try {
        var updatedDoc = Object.assign({}, doc.resource, req.body);
        updatedDoc.lastUpdated = new Date().toISOString();
        updatedDoc.id = req.params.id;

        var result = await toPromise(client.upsertDocumentAsync(colLink, updatedDoc));
        res.json(result.resource);
    } catch (error) {
        logger.error('Error updating assessment', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update assessment' });
    }
});

/* PUT assessment status */
router.put('/:id/status', authenticate, async function (req, res) {
    var validStatuses = ['draft', 'in-progress', 'completed', 'submitted', 'archived'];
    var newStatus = req.body.status;
    if (!newStatus || !validStatuses.includes(newStatus)) {
        return res.status(400).json({ error: 'Invalid status. Must be one of: ' + validStatuses.join(', ') });
    }

    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    var doc;
    try {
        doc = await toPromise(client.readDocumentAsync(docLink));
    } catch (error) {
        logger.error('Error reading assessment for status update', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        return res.status(404).json({ error: 'Assessment not found' });
    }

    var assessmentType = await lookupAssessmentType(doc.resource.category || doc.resource.assessmentTypeKey);
    var lockReason = await checkEditLock(doc.resource, assessmentType);
    if (lockReason) {
        logger.warn('Status change blocked on locked assessment', withReq(req, { assessmentId: req.params.id, status: doc.resource.status, newStatus }));
        return res.status(403).json({ error: lockReason, locked: true });
    }

    try {
        var updatedDoc = doc.resource;
        updatedDoc.status = newStatus;
        updatedDoc.lastUpdated = new Date().toISOString();

        var result = await toPromise(client.upsertDocumentAsync(colLink, updatedDoc));
        res.json(result.resource);
    } catch (error) {
        logger.error('Error updating assessment status', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update status' });
    }
});

/* PUT assessment responses */
router.put('/:id/responses', authenticate, validate(schemas.updateAssessmentResponses), async function (req, res) {
    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    var doc;
    try {
        doc = await toPromise(client.readDocumentAsync(docLink));
    } catch (error) {
        logger.error('Error reading assessment for responses', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        return res.status(404).json({ error: 'Assessment not found' });
    }

    var assessmentType = await lookupAssessmentType(doc.resource.category || doc.resource.assessmentTypeKey);
    var lockReason = await checkEditLock(doc.resource, assessmentType);
    if (lockReason) {
        logger.warn('Response save blocked on locked assessment', withReq(req, { assessmentId: req.params.id, status: doc.resource.status }));
        return res.status(403).json({ error: lockReason, locked: true });
    }

    try {
        var updatedDoc = doc.resource;
        var incoming = req.body.sections || req.body.responses || {};
        if (!updatedDoc.sections) {
            updatedDoc.sections = {};
        }
        Object.keys(incoming).forEach(function (sectionKey) {
            if (!updatedDoc.sections[sectionKey]) {
                updatedDoc.sections[sectionKey] = { title: sectionKey, scores: {} };
            }
            if (incoming[sectionKey].scores) {
                Object.assign(updatedDoc.sections[sectionKey].scores, incoming[sectionKey].scores);
            } else {
                Object.assign(updatedDoc.sections[sectionKey].scores, incoming[sectionKey]);
            }
        });
        updatedDoc.lastUpdated = new Date().toISOString();

        if (updatedDoc.status === 'draft') {
            updatedDoc.status = 'in-progress';
        }

        var result = await toPromise(client.upsertDocumentAsync(colLink, updatedDoc));
        res.json(result.resource);
    } catch (error) {
        logger.error('Error saving responses', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to save responses' });
    }
});

/* GET assessment summary */
router.get('/:id/summary', authenticate, function (req, res) {
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    client
        .readDocumentAsync(docLink)
        .then(function (doc) {
            var assessment = doc.resource;
            var sections = assessment.sections || {};
            var sectionSummaries = {};
            var sectionKeys = Object.keys(sections);
            var totalScore = 0;
            var totalCount = 0;

            sectionKeys.forEach(function (key) {
                var section = sections[key];
                var scores = section.scores || {};
                var values = Object.values(scores).filter(function (v) { return typeof v === 'number'; });
                var avg = values.length > 0 ? values.reduce(function (s, v) { return s + v; }, 0) / values.length : 0;
                sectionSummaries[key] = {
                    title: section.title || key,
                    average: Math.round(avg * 100) / 100,
                    questionCount: values.length,
                    scores: scores,
                };
                totalScore += avg;
                totalCount++;
            });

            res.json({
                id: assessment.id,
                title: assessment.title,
                status: assessment.status,
                overallScore: totalCount > 0 ? Math.round((totalScore / totalCount) * 100) / 100 : 0,
                sections: sectionSummaries,
                sectionCount: totalCount,
                created: assessment.created,
                lastUpdated: assessment.lastUpdated,
            });
        })
        .fail(function (error) {
            logger.error('Error reading assessment for summary', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
            res.status(404).json({ error: 'Assessment not found' });
        });
});

/* POST duplicate assessment */
router.post('/:id/duplicate', authenticate, function (req, res) {
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;
    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';

    client
        .readDocumentAsync(docLink)
        .then(function (doc) {
            var original = doc.resource;
            var duplicate = JSON.parse(JSON.stringify(original));
            duplicate.id = require('crypto').randomUUID();
            duplicate.title = (original.title || 'Assessment') + ' (Copy)';
            duplicate.status = 'draft';
            duplicate.created = new Date().toISOString();
            duplicate.lastUpdated = new Date().toISOString();
            duplicate.deleted = false;

            // Override author in production mode
            if (process.env.NODE_ENV !== 'development' && req.user) {
                duplicate.author = {
                    userName: req.user._json?.upn || req.user.emails?.[0]?.value || 'unknown@example.com',
                    name: req.user.displayName || 'Unknown User',
                    upn: req.user._json?.upn || req.user.emails?.[0]?.value || 'unknown@example.com'
                };
            }

            // Remove Cosmos metadata
            delete duplicate._rid;
            delete duplicate._self;
            delete duplicate._etag;
            delete duplicate._attachments;
            delete duplicate._ts;

            client
                .createDocumentAsync(colLink, duplicate)
                .then(function (result) {
                    res.status(201).json(result.resource);
                })
                .fail(function (error) {
                    logger.error('Error creating duplicate', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
                    res.status(500).json({ error: 'Failed to duplicate assessment' });
                });
        })
        .fail(function (error) {
            logger.error('Error reading assessment for duplication', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
            res.status(404).json({ error: 'Assessment not found' });
        });
});

/* PUT unlock assessment for editing (admin only) */
router.put('/:id/unlock', authenticate, async function (req, res) {
    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    // Require admin role
    var roles = req.user?.roles || [];
    if (process.env.NODE_ENV !== 'development' && !roles.includes('Assessment.Admin') && !roles.includes('Platform.Admin')) {
        return res.status(403).json({ error: 'Admin role required to unlock assessments' });
    }

    var doc;
    try {
        doc = await toPromise(client.readDocumentAsync(docLink));
    } catch (error) {
        logger.error('Error reading assessment for unlock', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        return res.status(404).json({ error: 'Assessment not found' });
    }

    var updatedDoc = doc.resource;
    if (updatedDoc.status !== 'completed' && updatedDoc.status !== 'submitted') {
        return res.status(400).json({ error: 'Only completed or submitted assessments can be unlocked' });
    }

    try {
        var adminUpn = req.user?._json?.upn || req.user?.emails?.[0]?.value || 'unknown';
        updatedDoc.unlockedForEdit = true;
        updatedDoc.unlockedBy = adminUpn;
        updatedDoc.unlockedAt = new Date().toISOString();
        updatedDoc.lastUpdated = new Date().toISOString();

        var result = await toPromise(client.upsertDocumentAsync(colLink, updatedDoc));
        logger.info('Assessment unlocked for editing', withReq(req, {
            assessmentId: req.params.id,
            unlockedBy: adminUpn,
            previousStatus: updatedDoc.status,
        }));
        res.json(result.resource);
    } catch (error) {
        logger.error('Error unlocking assessment', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to unlock assessment' });
    }
});

/* DELETE assessment */
router.delete('/:id', authenticate, function (req, res) {

    // This is a "soft delete" where the document is not physically deleted from the server
    // But instead has the field "deleted" toggled to true

    // define a link to the document
    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    // Read document
    client
        .readDocumentAsync(docLink)
        .then(function (doc) {

            // Copy original document
            var updatedDoc = doc.resource;

            // Update document's deleted attribute
            updatedDoc.deleted = true;

            client
                .upsertDocumentAsync(colLink, updatedDoc)
                .then(function (doc) {

                    // Successfully upserted document
                    logger.info('Successfully soft-deleted assessment', withReq(req, { assessmentId: req.params.id }));
                    res.send(true);

                })
                .fail(function (error) {
                    logger.error('Error soft-deleting assessment', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
                    res.send(false);
                });

        })
        .fail(function (error) {
            logger.error('Error reading assessment for deletion', withReq(req, { assessmentId: req.params.id, error: error.message, stack: error.stack }));
        });

});

module.exports = router;