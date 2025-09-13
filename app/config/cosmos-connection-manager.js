/**
 * Cosmos        this.database = process.env.COSMOS_DB_DATABASE || process.env.DOCUMENTDB_DATABASE || 'coecheck';
        this.useManagedIdentity = process.env.USE_MANAGED_IDENTITY === 'true';
        this.allowKeyFallbackInDev = process.env.ALLOW_COSMOS_KEY_FALLBACK === 'true'; Connection Helper with Managed Identity Support
 * Provides enhanced error handling and connection management
 */

const { CosmosClient } = require('@azure/cosmos');
const { DefaultAzureCredential, ManagedIdentityCredential, AzureCliCredential } = require('@azure/identity');

class CosmosConnectionManager {
    constructor() {
        this.client = null;
        this.isSetup = false;
        this.host = process.env.COSMOS_DB_ENDPOINT || process.env.DOCUMENTDB_ENDPOINT;
        this.masterKey = process.env.COSMOS_DB_KEY || process.env.DOCUMENTDB_PRIMARY_KEY;
        this.database = process.env.COSMOS_DB_DATABASE || process.env.DOCUMENTDB_DATABASE || 'coecheck';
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
            console.error('Failed to setup Cosmos DB client:', error);
            throw new Error(`Cosmos DB connection failed: ${error.message}`);
        }
    }

    async createClient() {
        if (!this.host) {
            throw new Error('Cosmos DB endpoint not configured');
        }

        console.log('Cosmos DB Endpoint:', this.host);
        console.log('Use Managed Identity:', this.useManagedIdentity);
        console.log('Azure Client ID:', this.azureClientId || 'Not specified');

        // Force AAD authentication for production-local mode since local auth is disabled
        if (process.env.NODE_ENV === 'production-local' || this.useManagedIdentity) {
            console.log('Using AAD authentication (required for production Cosmos DB)');
            return await this.createManagedIdentityClient();
        } else {
            return this.createKeyBasedClient();
        }
    }

    async createManagedIdentityClient() {
        console.log('Creating Cosmos client with Managed Identity...');
        
        try {
            let credential;
            
            if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'production-local') {
                // In local development, use Azure CLI credentials
                console.log('Using Azure CLI credentials for local development');
                credential = new AzureCliCredential();
            } else if (this.azureClientId) {
                // Use specific managed identity if client ID is provided
                credential = new ManagedIdentityCredential(this.azureClientId);
            } else {
                // Use default credential chain (will include managed identity in Azure)
                credential = new DefaultAzureCredential();
            }

            const client = new CosmosClient({ 
                endpoint: this.host, 
                aadCredentials: credential 
            });

            // Test the connection by attempting to read databases
            await client.databases.readAll().fetchAll();
            console.log('Successfully connected to Cosmos DB using AAD authentication');
            
            return client;
        } catch (error) {
            console.error('AAD authentication failed:', error.message);
            
            if (this.allowKeyFallbackInDev && this.masterKey) {
                console.log('Falling back to key-based authentication (dev only, explicitly allowed)...');
                return this.createKeyBasedClient();
            } else {
                throw new Error(`AAD authentication failed and key fallback is disabled: ${error.message}`);
            }
        }
    }

    createKeyBasedClient() {
        if (!this.masterKey) {
            throw new Error('Cosmos DB key not configured');
        }

        console.log('Creating Cosmos client with key-based authentication...');
        console.log('Cosmos DB Key:', this.masterKey ? 'Set' : 'Not Set');
        
        return new CosmosClient({ 
            endpoint: this.host, 
            key: this.masterKey 
        });
    }

    async setupDatabase() {
        console.log('Setting up Cosmos DB database:', this.database);
        
        try {
            const querySpec = {
                query: 'SELECT * FROM root r WHERE r.id = @id',
                parameters: [{ name: '@id', value: this.database }]
            };

            const { resources: databases } = await this.client.databases.query(querySpec).fetchAll();

            if (databases.length === 0) {
                console.log('Database does not exist, it will be created when needed');
            } else {
                console.log('Database already exists');
            }
        } catch (error) {
            console.error('Error checking database existence:', error.message);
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
            console.error(`Failed to query documents from ${collection}:`, error);
            throw error;
        }
    }
}

module.exports = CosmosConnectionManager;
