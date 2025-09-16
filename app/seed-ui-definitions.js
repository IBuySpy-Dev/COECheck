// Simple UI definition seeding script
const fs = require('fs');
const path = require('path');

// Manually load environment variables
const dotenv = require('dotenv');
const envPath = path.join(__dirname, '.env.production-local');
console.log('Loading environment from:', envPath);
dotenv.config({ path: envPath });

// Import only what we need
const CosmosConnectionManager = require('./config/cosmos-connection-manager');

async function seedUIDefinitions() {
    try {
        console.log('🌱 Starting UI definitions seeding...');
        
        // Initialize Cosmos DB connection
        const cosmosManager = new CosmosConnectionManager();
        
        // Canonical UI definitions now reside in assessment-types/<type>/ui and assessment-common/ui
        const uiFiles = [
            { file: 'config/assessment-types/coecheck/ui/home-ui.json', id: 'home' },
            { file: 'config/assessment-types/coecheck/ui/new-assessment-ui.json', id: 'new-assessment' },
            { file: 'config/assessment-types/coecheck/ui/topnav-ui.json', id: 'topnav' },
            { file: 'config/assessment-types/coecheck/ui/admin-ui.json', id: 'admin' }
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
                    await cosmosManager.upsertDocument('UIDefinitions', document);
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
        console.error('❌ Failed to seed UI definitions:', error);
    } finally {
        process.exit(0);
    }
}

// Run the seeding
if (require.main === module) {
    seedUIDefinitions();
}
