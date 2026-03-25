var express = require('express');
var router = express.Router();
var authenticate = require('../middleware/authenticate');
var path = require('path');
var fs = require('fs');
const { logger, withReq } = require('../utility/logger');

// setup DocDB
var client = require('../config/data').docDbClient();
var config = {
    database: require('../config/data').db
};

/* GET rubric */
router.get('/', authenticate, function (req, res) {

    // define database and column links
    var dbLink = 'dbs/' + config.database;
    var collLink = dbLink + '/colls/' + 'Schema';

    // define a schema spec
    var querySpec = {
        query: 'SELECT TOP 1 * FROM c ORDER BY c.version DESC'
    };

    // Query DocDB for the latest schema
    client
        .queryDocuments(collLink, querySpec)
        .toArrayAsync()
        .then(function (result) {

            // Log the schema version
            logger.info('Using schema version', withReq(req, { version: result.feed[0].version }));

            // Return schema value directly (not as array)
            res.json(result.feed[0]);

        })
        .fail(function (error) {
            logger.error('Error querying schema', withReq(req, { error: error.message, stack: error.stack }));
        });

});

module.exports = router;

/**
 * Additional route: GET /api/schema/:assessmentType
 * This supports per-assessment-type schema retrieval in production.
 * Falls back to local filesystem when Cosmos DB doesn't have the document.
 */

// Helper: serve local schema file with coecheck fallback
function serveLocalSchema(res, assessmentType) {
    try {
        var schemaPath = path.join(__dirname, `../config/assessment-types/${assessmentType}/schemas/schema.json`);
        if (fs.existsSync(schemaPath)) {
            var schemaData = fs.readFileSync(schemaPath, 'utf8');
            return res.json(JSON.parse(schemaData));
        }
        // Fallback to coecheck schema
        var fallbackPath = path.join(__dirname, '../config/assessment-types/coecheck/schemas/schema.json');
        if (fs.existsSync(fallbackPath)) {
            var fallbackData = fs.readFileSync(fallbackPath, 'utf8');
            return res.json(JSON.parse(fallbackData));
        }
        return res.status(404).json({ error: 'Schema not found for assessment type: ' + assessmentType });
    } catch (err) {
        logger.error('Error serving local schema', { assessmentType, error: err.message, stack: err.stack });
        return res.status(500).json({ error: 'Error reading schema: ' + err.message });
    }
}

// Per-type schema endpoint (no auth in dev; in prod, authenticate is applied at router mount level if needed)
router.get('/:assessmentType', authenticate, function(req, res) {
    var assessmentType = req.params.assessmentType;
    // For now, prefer local filesystem for per-type schemas
    return serveLocalSchema(res, assessmentType);
});