/**
 * Bootstrap the document DB with sample templates from /app/config/documents
 * This utility sets up initial data for Milepost assessments, groups, and schema
 */

const fs = require('fs');
const path = require('path');
const data = require('../config/data');

async function bootstrapDocumentDB() {
    try {
        console.log('Starting DocumentDB bootstrap...');
        
        const client = data.docDbClient();
        const config = { database: data.db };
        
        // Load sample documents
        const documentsPath = path.join(__dirname, '../config/documents');
        
        // Bootstrap assessments
        await bootstrapCollection(client, config, 'Assessments', 
            path.join(documentsPath, 'assessments.json'));
        
        // Bootstrap groups
        await bootstrapCollection(client, config, 'Groups', 
            path.join(documentsPath, 'groups.json'));
        
        // Bootstrap schema
        await bootstrapCollection(client, config, 'Schema', 
            path.join(documentsPath, 'schema.json'));
        
        console.log('DocumentDB bootstrap completed successfully');
        
    } catch (error) {
        console.error('Error during DocumentDB bootstrap:', error);
        throw error;
    }
}

async function bootstrapCollection(client, config, collectionName, jsonFilePath) {
    try {
        console.log(`Bootstrapping collection: ${collectionName}`);
        
        // Check if file exists
        if (!fs.existsSync(jsonFilePath)) {
            console.warn(`Sample data file not found: ${jsonFilePath}`);
            return;
        }
        
        // Read sample data
        const sampleData = JSON.parse(fs.readFileSync(jsonFilePath, 'utf8'));
        
        // Define collection link
        const collLink = `dbs/${config.database}/colls/${collectionName}`;
        
        // Handle both array and single object formats
        const documents = Array.isArray(sampleData) ? sampleData : [sampleData];
        
        // Insert sample documents
        for (const document of documents) {
            try {
                await client.createDocumentAsync(collLink, document);
                console.log(`Inserted document into ${collectionName}: ${document.id || 'unnamed'}`);
            } catch (error) {
                if (error.code === 409) {
                    console.log(`Document already exists in ${collectionName}: ${document.id || 'unnamed'}`);
                } else {
                    console.error(`Error inserting document into ${collectionName}:`, error);
                }
            }
        }
        
    } catch (error) {
        console.error(`Error bootstrapping collection ${collectionName}:`, error);
        throw error;
    }
}

// Export functions for use in other modules
module.exports = {
    bootstrapDocumentDB,
    bootstrapCollection
};

// Allow running this script directly
if (require.main === module) {
    bootstrapDocumentDB()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error('Bootstrap failed:', error);
            process.exit(1);
        });
}