const { CosmosClient } = require('@azure/cosmos');
const { DefaultAzureCredential, ManagedIdentityCredential, AzureCliCredential } = require('@azure/identity');
const { logger } = require('../utility/logger');

class CosmosConnectionManager {
    constructor() {
        this.client = null;
        this.isSetup = false;
        this.host = process.env.COSMOS_DB_ENDPOINT || process.env.DOCUMENTDB_ENDPOINT;
        this.masterKey = process.env.COSMOS_DB_KEY || process.env.DOCUMENTDB_PRIMARY_KEY;
        this.database = process.env.COSMOS_DB_DATABASE || process.env.DOCUMENTDB_DATABASE || 'nextrung';
        this.useManagedIdentity = process.env.USE_MANAGED_IDENTITY === 'true';
        this.allowKeyFallbackInDev = process.env.ALLOW_COSMOS_KEY_FALLBACK === 'true';
        this.azureClientId = process.env.AZURE_CLIENT_ID;
    }

    async getClient() {
        if (this.client && this.isSetup) {
            return this.client;
        }

        try {
            this.client = await this.createClient();
            await this.setupDatabase();
            this.isSetup = true;
            return this.client;
        } catch (error) {
            logger.error('Failed to setup Cosmos DB client', { error: error.message, stack: error.stack });
            throw new Error(`Cosmos DB connection failed: ${error.message}`);
        }
    }

    async createClient() {
        if (!this.host) {
            throw new Error('Cosmos DB endpoint not configured');
        }

        logger.info('Cosmos DB connection config', { endpoint: this.host, useManagedIdentity: this.useManagedIdentity, hasClientId: !!this.azureClientId });

        // Force AAD authentication for production-local mode since local auth is disabled
        if (process.env.NODE_ENV === 'production-local' || this.useManagedIdentity) {
            logger.info('Using AAD authentication for Cosmos DB');
            return await this.createManagedIdentityClient();
        } else {
            return this.createKeyBasedClient();
        }
    }

    async createManagedIdentityClient() {
        logger.info('Creating Cosmos client with Managed Identity');
        
        try {
            let credential;
            
            if (this.azureClientId) {
                // Use specific managed identity if client ID is provided
                logger.info('Using ManagedIdentityCredential with configured client ID');
                credential = new ManagedIdentityCredential(this.azureClientId);
            } else {
                // Use default credential chain (Azure CLI for local dev, managed identity in App Service)
                logger.info('Using DefaultAzureCredential (handles local Azure CLI or App Service managed identity)');
                credential = new DefaultAzureCredential();
            }

            const client = new CosmosClient({ 
                endpoint: this.host, 
                aadCredentials: credential 
            });

            // Test the connection by attempting to read databases
            await client.databases.readAll().fetchAll();
            logger.info('Successfully connected to Cosmos DB using AAD authentication');
            
            return client;
        } catch (error) {
            logger.error('AAD authentication failed', { error: error.message, strategy: 'managed identity' });
            
            // Always allow key-based fallback (both dev and production) when key is available
            if (this.masterKey) {
                logger.warn('Falling back to key-based authentication (Cosmos DB primary key)');
                return this.createKeyBasedClient();
            } else {
                throw new Error(`AAD authentication failed and no key-based fallback available: ${error.message}`);
            }
        }
    }

    createKeyBasedClient() {
        if (!this.masterKey) {
            throw new Error('Cosmos DB key not configured');
        }

        logger.info('Creating Cosmos client with key-based authentication');
        
        return new CosmosClient({ 
            endpoint: this.host, 
            key: this.masterKey 
        });
    }

    async setupDatabase() {
        logger.info('Setting up Cosmos DB database', { database: this.database });
        
        try {
            const querySpec = {
                query: 'SELECT * FROM root r WHERE r.id = @id',
                parameters: [{ name: '@id', value: this.database }]
            };

            const { resources: databases } = await this.client.databases.query(querySpec).fetchAll();

            if (databases.length === 0) {
                logger.info('Database does not exist, it will be created when needed');
            } else {
                logger.info('Cosmos DB database already exists');
            }
        } catch (error) {
            logger.error('Error checking database existence', { error: error.message });
            // Don't throw here - let the application continue and handle database creation as needed
        }
    }

    async getDocument(collection, id) {
        try {
            const client = await this.getClient();
            const container = client.database(this.database).container(collection);
            const { resource: document } = await container.item(id, id).read();
            return document;
        } catch (error) {
            if (error.code === 404) {
                return null;
            }
            throw error;
        }
    }

    async createDocument(collection, document) {
        try {
            const client = await this.getClient();
            const container = client.database(this.database).container(collection);
            const { resource: createdDocument } = await container.items.create(document);
            return createdDocument;
        } catch (error) {
            throw error;
        }
    }

    async upsertDocument(collection, id, document) {
        try {
            const client = await this.getClient();
            const container = client.database(this.database).container(collection);
            document.id = id;
            const { resource: upsertedDocument } = await container.items.upsert(document);
            return upsertedDocument;
        } catch (error) {
            throw error;
        }
    }

    async updateDocument(collection, id, document) {
        try {
            const client = await this.getClient();
            const container = client.database(this.database).container(collection);
            document.id = id;
            const { resource: updatedDocument } = await container.item(id, id).replace(document);
            return updatedDocument;
        } catch (error) {
            throw error;
        }
    }

    async deleteDocument(collection, id) {
        try {
            const client = await this.getClient();
            const container = client.database(this.database).container(collection);
            await container.item(id, id).delete();
            return { success: true };
        } catch (error) {
            if (error.code === 404) {
                return { success: true }; // Already deleted
            }
            throw error;
        }
    }

    async queryDocuments(collection, querySpec) {
        try {
            const client = await this.getClient();
            const container = client.database(this.database).container(collection);
            const { resources: items } = await container.items.query(querySpec).fetchAll();
            return items;
        } catch (error) {
            logger.error('Failed to query documents', { collection, error: error.message, stack: error.stack });
            throw error;
        }
    }
}

module.exports = CosmosConnectionManager;
