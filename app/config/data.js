const fs = require('fs');
const CosmosConnectionManager = require('./cosmos-connection-manager');

// Initialize the connection manager
const connectionManager = new CosmosConnectionManager();

// Define collection names and starter JSON documents
// Seed data lives in dev-fallback/coecheck/data/ and assessment-types/*/schemas/
const collectionDefinitions = [
    { body: { id: "Assessments" }, docsRef: __dirname + '/dev-fallback/coecheck/data/assessments.json' },
    { body: { id: "Groups" }, docsRef: __dirname + '/dev-fallback/coecheck/data/groups.json' },
    { body: { id: "Schema" }, docsRef: __dirname + '/assessment-types/coecheck/schemas/schema.json' },
];

module.exports = {

    docDbSetup: false,

    docDbClient: async function () {
        try {
            console.log('Getting Cosmos DB client...');
            const client = await connectionManager.getClient();
            
            if (!this.docDbSetup) {
                console.log('Setting up Cosmos DB database and collections...');
                this.docDbSetup = true;
                await setupDocDb(client, connectionManager.database);
            }
            
            return client;
        } catch (error) {
            console.error('Failed to get Cosmos DB client:', error.message);
            
            // Return a mock client for development/testing when Cosmos is not available
            console.log('Using mock Cosmos DB client as fallback');
            return createMockClient();
        }
    },

    db: process.env.COSMOS_DB_DATABASE || process.env.DOCUMENTDB_DATABASE || 'coecheck'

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
            console.log('No database found in Cosmos DB');
            await createDatabase(client, databaseId);
        } else {
            console.log('Database already exists');
        }
    } catch (error) {
        console.error('Error during database setup:', error.message);
        // Don't throw - let the application continue
    }
}

async function createDatabase(client, databaseId) {
    try {
        console.log('Creating Cosmos DB database and collections');

        const { database } = await client.databases.createIfNotExists({ id: databaseId });

        for (const collectionDefinition of collectionDefinitions) {
            const { container } = await database.containers.createIfNotExists(collectionDefinition.body);

            try {
                const data = fs.readFileSync(collectionDefinition.docsRef, 'utf8');
                const parsedDocuments = JSON.parse(data);

                for (const document of parsedDocuments) {
                    await container.items.create(document);
                }
                console.log(`Created collection: ${collectionDefinition.body.id}`);
            } catch (fileError) {
                console.warn(`Could not load seed data for ${collectionDefinition.body.id}:`, fileError.message);
            }
        }
    } catch (error) {
        console.error('Error creating database:', error.message);
        throw error;
    }
}
