var express = require('express');
var router = express.Router();
var passport = require('passport');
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