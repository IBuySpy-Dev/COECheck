const fs = require('fs');
const CosmosConnectionManager = require('./cosmos-connection-manager');
const { logger } = require('../utility/logger');
const { discoverAssessmentTypes, discoverSchemaFiles } = require('../scripts/seed-database');

// Initialize the connection manager
const connectionManager = new CosmosConnectionManager();

// Seed data paths discovered dynamically from assessment-types
const DEV_FALLBACK_DATA = __dirname + '/dev-fallback/coecheck/data';

module.exports = {

    docDbSetup: false,

    docDbClient: async function () {
        try {
            logger.info('Getting Cosmos DB client');
            const client = await connectionManager.getClient();
            
            if (!this.docDbSetup) {
                logger.info('Setting up Cosmos DB database and collections');
                this.docDbSetup = true;
                await setupDocDb(client, connectionManager.database);
            }
            
            return client;
        } catch (error) {
            logger.error('Failed to get Cosmos DB client', { error: error.message });
            
            // Return a mock client for development/testing when Cosmos is not available
            logger.warn('Using mock Cosmos DB client as fallback');
            return createMockClient();
        }
    },

    db: process.env.COSMOS_DB_DATABASE || process.env.DOCUMENTDB_DATABASE || 'nextrung'

};

function createMockClient() {
    return {
        databases: {
            query: () => ({ fetchAll: async () => ({ resources: [] }) }),
            createIfNotExists: async () => ({ database: { 
                containers: { 
                    createIfNotExists: async () => ({ container: { items: { create: async () => {} } } }) 
                } 
            } })
        }
    };
}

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
