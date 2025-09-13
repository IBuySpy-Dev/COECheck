// Minimal seeding script without server dependencies
const { CosmosClient } = require('@azure/cosmos');
const { AzureCliCredential } = require('@azure/identity');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment
dotenv.config({ path: '.env.production-local' });

async function seedUIDefinitions() {
    try {
        console.log('🌱 Starting UI definitions seeding...');
        
        // Create Cosmos client directly
        const credential = new AzureCliCredential();
        const client = new CosmosClient({ 
            endpoint: process.env.COSMOS_DB_ENDPOINT, 
            aadCredentials: credential 
        });
        
        const database = client.database('coecheck');
        const container = database.container('ui_definitions');
        
        // UI definitions directory
        const uiDefDir = path.join(__dirname, 'config', 'documents');
        
        // List of UI definition files to seed
        const uiFiles = [
            { file: 'config/assessments/coecheck/ui/home-ui.json', id: 'home' },
            { file: 'config/documents/new-assessment-ui.json', id: 'new-assessment' },
            { file: 'config/documents/topnav-ui.json', id: 'topnav' },
            { file: 'config/documents/assessment-dashboard-ui.json', id: 'assessment-dashboard' }
        ];
        
        for (const uiFile of uiFiles) {
            const filePath = path.join(__dirname, uiFile.file);
            
            if (fs.existsSync(filePath)) {
                console.log(`📄 Reading ${uiFile.file}...`);
                
                const content = fs.readFileSync(filePath, 'utf8');
                const uiDefinition = JSON.parse(content);
                
                // Add required Cosmos DB fields
                const document = {
                    id: uiFile.id,
                    type: 'ui-definition',
                    pageKey: uiFile.id,
                    ...uiDefinition,
                    _ts: Math.floor(Date.now() / 1000)
                };
                
                try {
                    console.log(`💾 Upserting UI definition for ${uiFile.id}...`);
                    await container.items.upsert(document);
                    console.log(`✅ Successfully seeded ${uiFile.id} UI definition`);
                } catch (error) {
                    console.error(`❌ Failed to seed ${uiFile.id}:`, error.message);
                }
            } else {
                console.log(`⚠️  UI file not found: ${filePath}`);
            }
        }
        
        console.log('🎉 UI definitions seeding completed!');
        
    } catch (error) {
        console.error('💥 Failed to seed UI definitions:', error);
    }
}

// Run the seeding
seedUIDefinitions().then(() => process.exit(0));
