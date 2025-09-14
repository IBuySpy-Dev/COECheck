const path = require('path');
const fs = require('fs').promises;
const CosmosConnectionManager = require('../config/cosmos-connection-manager');

async function seedUIDefinitions() {
    try {
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        // UI definitions to seed with their file paths
        const uiDefinitions = [
            {
                id: 'home',
                filePath: '../config/assessment-types/coecheck/ui/home-ui.json'
            },
            {
                id: 'topnav',
                filePath: '../config/dev-fallback/fallback-ui/topnav-ui.json'
            },
            {
                id: 'new-assessment',
                filePath: '../config/dev-fallback/fallback-ui/new-assessment-ui.json'
            }
        ];

        console.log('🔄 Seeding UI definitions...');

        for (const def of uiDefinitions) {
            try {
                const filePath = path.join(__dirname, def.filePath);
                console.log(`📁 Reading ${def.id} from ${filePath}`);
                
                const jsonContent = await fs.readFile(filePath, 'utf8');
                const uiData = JSON.parse(jsonContent);
                
                // Add metadata
                uiData.id = def.id;
                uiData._ts = Date.now();
                
                console.log(`💾 Upserting ${def.id} UI definition...`);
                await cosmosManager.upsertDocument('ui_definitions', def.id, uiData);
                console.log(`✅ Successfully seeded ${def.id}`);
            } catch (error) {
                console.error(`❌ Failed to seed ${def.id}:`, error.message);
            }
        }

        console.log('🎉 UI definitions seeding completed!');
        
    } catch (error) {
        console.error('❌ Failed to seed UI definitions:', error);
        process.exit(1);
    }
}

// Run the seeding if called directly
if (require.main === module) {
    seedUIDefinitions().then(() => {
        console.log('✅ Seeding completed successfully');
        process.exit(0);
    });
}

module.exports = { seedUIDefinitions };
