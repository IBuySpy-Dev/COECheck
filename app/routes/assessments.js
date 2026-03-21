var express = require('express');
var router = express.Router();
var authenticate = require('../middleware/authenticate');

// setup DocDB
var client = require('../config/data').docDbClient();
var config = {
    database: require('../config/data').db
};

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
            console.error(error);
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
            console.error(error);
        });

});

/* POST my assessments */
router.post('/my', authenticate, function (req, res) {
    console.log('🔐 Assessments API: Request for my assessments');
    console.log('🔐 Assessments API: User authenticated:', !!req.user);
    console.log('🔐 Assessments API: Request body:', req.body);
    
    if (!req.user) {
        console.log('🔐 Assessments API: No authenticated user - returning 401');
        return res.status(401).json({
            error: 'Not authenticated',
            message: 'User must be authenticated to access assessments'
        });
    }
    
    const userUpn = req.body.upn || req.user._json?.upn || req.user.emails?.[0]?.value;
    console.log('🔐 Assessments API: Query UPN:', userUpn);
    console.log('🔐 Assessments API: User roles:', req.user.roles || req.user._json?.roles || []);

    // Define a link to the collection
    var collLink = 'dbs/' + config.database + '/colls/' + 'Assessments';

    // Create a query
    var docsQuerySpec = {
        query: 'SELECT * FROM r  WHERE r.deleted=false AND r.author.upn = "' + userUpn + '"'
    };
    
    console.log('🔐 Assessments API: Query spec:', docsQuerySpec);

    // Query for all documents in the collection matching the given user name
    client
        .queryDocuments(collLink, docsQuerySpec)
        .toArrayAsync()
        .then(function (docs) {

            // return all documents to the client as JSON 
            res.json(docs.feed);

        })
        .fail(function (error) {
            console.error(error);
        });

});

/* POST assessment */
router.post('/', authenticate, function (req, res) {
    console.log('🔐 Assessments API: Creating new assessment');
    console.log('🔐 Assessments API: User authenticated:', !!req.user);
    
    if (!req.user) {
        console.log('🔐 Assessments API: No authenticated user - returning 401');
        return res.status(401).json({
            error: 'Not authenticated',
            message: 'User must be authenticated to create assessments'
        });
    }

    var documentData = req.body;
    
    // In production/production_local mode, override author information with authenticated user data
    if (process.env.NODE_ENV !== 'development') {
        console.log('🔐 Assessments API: Production mode - using authenticated user as author');
        console.log('🔐 Assessments API: Authenticated user details:', {
            displayName: req.user.displayName,
            upn: req.user._json?.upn || req.user.emails?.[0]?.value,
            roles: req.user.roles || req.user._json?.roles || []
        });
        
        // Override the author information with authenticated user data
        documentData.author = {
            userName: req.user._json?.upn || req.user.emails?.[0]?.value || 'unknown@example.com',
            name: req.user.displayName || 'Unknown User',
            upn: req.user._json?.upn || req.user.emails?.[0]?.value || 'unknown@example.com'
        };
        
        console.log('🔐 Assessments API: Set author to:', documentData.author);
    } else {
        console.log('🔐 Assessments API: Development mode - using frontend author data');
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

    // Create a new document
    client
        .createDocumentAsync(collLink, documentData)
        .then(function (result) {
            console.log('🔐 Assessments API: Successfully created assessment:', result.resource.id);
            console.log('🔐 Assessments API: Assessment author:', result.resource.author);
            
            // return the document back to the client 
            res.json(result.resource);

        })
        .fail(function (error) {
            console.error('🔐 Assessments API: Error creating assessment:', error);
            res.status(500).json({
                error: 'Failed to create assessment',
                message: error.message
            });
        });

});

/* PUT assessment */
router.put('/:id', authenticate, function (req, res) {
    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    client
        .readDocumentAsync(docLink)
        .then(function (doc) {
            var updatedDoc = Object.assign({}, doc.resource, req.body);
            updatedDoc.lastUpdated = new Date().toISOString();
            updatedDoc.id = req.params.id;

            client
                .upsertDocumentAsync(colLink, updatedDoc)
                .then(function (result) {
                    res.json(result.resource);
                })
                .fail(function (error) {
                    console.error('Error updating assessment:', error);
                    res.status(500).json({ error: 'Failed to update assessment' });
                });
        })
        .fail(function (error) {
            console.error('Error reading assessment for update:', error);
            res.status(404).json({ error: 'Assessment not found' });
        });
});

/* PUT assessment status */
router.put('/:id/status', authenticate, function (req, res) {
    var validStatuses = ['draft', 'in-progress', 'completed', 'submitted', 'archived'];
    var newStatus = req.body.status;
    if (!newStatus || !validStatuses.includes(newStatus)) {
        return res.status(400).json({ error: 'Invalid status. Must be one of: ' + validStatuses.join(', ') });
    }

    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    client
        .readDocumentAsync(docLink)
        .then(function (doc) {
            var updatedDoc = doc.resource;
            updatedDoc.status = newStatus;
            updatedDoc.lastUpdated = new Date().toISOString();

            client
                .upsertDocumentAsync(colLink, updatedDoc)
                .then(function (result) {
                    res.json(result.resource);
                })
                .fail(function (error) {
                    console.error('Error updating status:', error);
                    res.status(500).json({ error: 'Failed to update status' });
                });
        })
        .fail(function (error) {
            console.error('Error reading assessment for status update:', error);
            res.status(404).json({ error: 'Assessment not found' });
        });
});

/* PUT assessment responses */
router.put('/:id/responses', authenticate, function (req, res) {
    var colLink = 'dbs/' + config.database + '/colls/' + 'Assessments';
    var docLink = 'dbs/' + config.database + '/colls/' + 'Assessments' + '/docs/' + req.params.id;

    client
        .readDocumentAsync(docLink)
        .then(function (doc) {
            var updatedDoc = doc.resource;
            // Merge incoming section responses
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

            // Auto-set status to in-progress if still draft
            if (updatedDoc.status === 'draft') {
                updatedDoc.status = 'in-progress';
            }

            client
                .upsertDocumentAsync(colLink, updatedDoc)
                .then(function (result) {
                    res.json(result.resource);
                })
                .fail(function (error) {
                    console.error('Error saving responses:', error);
                    res.status(500).json({ error: 'Failed to save responses' });
                });
        })
        .fail(function (error) {
            console.error('Error reading assessment for responses:', error);
            res.status(404).json({ error: 'Assessment not found' });
        });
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
            console.error('Error reading assessment for summary:', error);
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
                    console.error('Error creating duplicate:', error);
                    res.status(500).json({ error: 'Failed to duplicate assessment' });
                });
        })
        .fail(function (error) {
            console.error('Error reading assessment for duplication:', error);
            res.status(404).json({ error: 'Assessment not found' });
        });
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
                    console.log('Successfully upserted ' + req.params.id);
                    res.send(true);

                })
                .fail(function (error) {
                    console.log('There was an error with the upsert on ' + req.params.id);
                    console.error(error);
                    res.send(false);
                });

        })
        .fail(function (error) {
            console.error(error);
        });

});

module.exports = router;