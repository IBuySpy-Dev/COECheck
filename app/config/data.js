const fs = require('fs');
const CosmosConnectionManager = require('./cosmos-connection-manager');
const { logger } = require('../utility/logger');
const { discoverAssessmentTypes, discoverSchemaFiles } = require('../scripts/seed-database');
const { createLegacyDocDbClient, createEmptyLegacyClient, asQ } = require('./legacy-docdb-client');

// Initialize the connection manager
const connectionManager = new CosmosConnectionManager();

// Seed data paths discovered dynamically from assessment-types
const DEV_FALLBACK_DATA = __dirname + '/dev-fallback/coecheck/data';

// Core containers used by production routes (ensure exist on first connect)
const CORE_CONTAINERS = [
    'Assessments',
    'AssessmentInstances',
    'AssessmentTypes',
    'AssessmentVersions',
    'AssessmentAnalytics',
    'Groups',
    'Users',
    'Activity',
    'Schema',
    'SystemConfig',
    'FeatureFlags',
    'UsageEvents', // #586 meters
];

let legacyClientPromise = null;

async function resolveLegacyClient() {
    try {
        logger.info('Getting Cosmos DB client');
        const sdkClient = await connectionManager.getClient();

        if (!module.exports.docDbSetup) {
            logger.info('Setting up Cosmos DB database and collections');
            module.exports.docDbSetup = true;
            await setupDocDb(sdkClient, connectionManager.database);
            await ensureCoreContainers(sdkClient, connectionManager.database);
        }

        return createLegacyDocDbClient(async () => sdkClient);
    } catch (error) {
        logger.error('Failed to get Cosmos DB client', { error: error.message });
        logger.warn('Using empty legacy DocDB client as fallback');
        return createEmptyLegacyClient();
    }
}

/**
 * Returns a DocumentDB-compatible client facade backed by @azure/cosmos + MI/RBAC.
 * Safe to call with or without await; methods themselves are async/Q-style.
 */
function docDbClient() {
    if (!legacyClientPromise) {
        legacyClientPromise = resolveLegacyClient();
    }

    // Synchronous facade so module-level `var client = docDbClient()` still works.
    // Each method awaits the resolved legacy client first and returns Q-style promises (.fail).
    const facade = {
        queryDocuments(collLink, querySpec) {
            return {
                toArrayAsync: () => asQ(
                    legacyClientPromise.then((c) => c.queryDocuments(collLink, querySpec).toArrayAsync())
                ),
            };
        },
        readDocumentAsync(docLink) {
            return asQ(legacyClientPromise.then((c) => c.readDocumentAsync(docLink)));
        },
        createDocumentAsync(collLink, document) {
            return asQ(legacyClientPromise.then((c) => c.createDocumentAsync(collLink, document)));
        },
        upsertDocumentAsync(collLink, document) {
            return asQ(legacyClientPromise.then((c) => c.upsertDocumentAsync(collLink, document)));
        },
        replaceDocumentAsync(docLink, document) {
            return asQ(legacyClientPromise.then((c) => c.replaceDocumentAsync(docLink, document)));
        },
        deleteDocumentAsync(docLink) {
            return asQ(legacyClientPromise.then((c) => c.deleteDocumentAsync(docLink)));
        },
        then(onFulfilled, onRejected) {
            return asQ(legacyClientPromise).then(onFulfilled, onRejected);
        },
        catch(onRejected) {
            return asQ(legacyClientPromise).catch(onRejected);
        },
        fail(handler) {
            return asQ(legacyClientPromise).catch(handler);
        },
    };

    return facade;
}

async function ensureCoreContainers(client, databaseId) {
    try {
        const { database } = await client.databases.createIfNotExists({ id: databaseId });
        for (const id of CORE_CONTAINERS) {
            await database.containers.createIfNotExists({ id });
        }
        logger.info('Ensured core Cosmos containers', { count: CORE_CONTAINERS.length });
    } catch (error) {
        logger.warn('Could not ensure core containers', { error: error.message });
    }
}

module.exports = {
    docDbSetup: false,
    docDbClient,
    db: process.env.COSMOS_DB_DATABASE || process.env.DOCUMENTDB_DATABASE || 'nextrung',
    // test helper
    _resetClientCache: function resetClientCache() {
        legacyClientPromise = null;
        module.exports.docDbSetup = false;
    },
};

async function setupDocDb(client, databaseId) {
    try {
        const querySpec = {
            query: 'SELECT * FROM root r WHERE r.id = @id',
            parameters: [{ name: '@id', value: databaseId }]
        };

        const { resources: databases } = await client.databases.query(querySpec).fetchAll();

        if (databases.length === 0) {
            logger.info('No database found in Cosmos DB');
            await createDatabase(client, databaseId);
        } else {
            logger.info('Database already exists');
        }
    } catch (error) {
        logger.error('Error during database setup', { error: error.message });
        // Don't throw - let the application continue
    }
}

async function createDatabase(client, databaseId) {
    try {
        logger.info('Creating Cosmos DB database and collections');

        const { database } = await client.databases.createIfNotExists({ id: databaseId });

        // Build collection definitions dynamically from assessment types
        const collectionDefinitions = [
            { body: { id: "Assessments" }, docsRef: DEV_FALLBACK_DATA + '/assessments.json' },
            { body: { id: "Groups" }, docsRef: DEV_FALLBACK_DATA + '/groups.json' },
        ];

        // Add schema collections discovered from all assessment types
        const types = discoverAssessmentTypes();
        for (const typeName of types) {
            const schemas = discoverSchemaFiles(typeName);
            for (const sf of schemas) {
                collectionDefinitions.push({
                    body: { id: "Schema" },
                    docsRef: sf.file,
                });
            }
        }

        // De-duplicate by collection id (only create container once)
        const seenContainers = new Set();
        for (const collectionDefinition of collectionDefinitions) {
            if (!seenContainers.has(collectionDefinition.body.id)) {
                await database.containers.createIfNotExists(collectionDefinition.body);
                seenContainers.add(collectionDefinition.body.id);
            }

            const { container } = await database.containers.createIfNotExists(collectionDefinition.body);

            try {
                const data = fs.readFileSync(collectionDefinition.docsRef, 'utf8');
                const parsedDocuments = JSON.parse(data);
                const docs = Array.isArray(parsedDocuments) ? parsedDocuments : [parsedDocuments];

                for (const document of docs) {
                    await container.items.create(document);
                }
                logger.info('Created collection', { collection: collectionDefinition.body.id });
            } catch (fileError) {
                logger.warn('Could not load seed data', { collection: collectionDefinition.body.id, error: fileError.message });
            }
        }
    } catch (error) {
        logger.error('Error creating database', { error: error.message });
        throw error;
    }
}
