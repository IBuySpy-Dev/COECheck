/**
 * Schema Standardization Demo
 * Demonstrates migration and validation tools
 * 
 * DEMO/DEVELOPMENT SCRIPT ONLY - NOT FOR PRODUCTION USE
 * This script contains console logging with emoji for demonstration purposes.
 * It is intended to be run manually for testing and demonstration.
 * 
 * Usage: node demo-standardization.js
 */

const path = require('path');
const fs = require('fs');
const migrator = require('./schema-migrator');
const validator = require('./schema-validator');

// Example v1.0 GitHub Skills-style schema
const githubSkillsV1 = {
  "name": "JavaScript Fundamentals",
  "description": "Core JavaScript programming concepts",
  "level_100": {
    "value": 100,
    "description": "Basic syntax and variables",
    "actions": ["Learn variable declaration", "Practice basic syntax"],
    "resources": ["MDN JavaScript Guide"]
  },
  "level_200": {
    "value": 200,
    "description": "Functions and scope",
    "suggestedActions": ["Master function declarations", "Understand scope"],
    "resources": [
      { "title": "Functions Guide", "url": "https://example.com/functions", "type": "article" }
    ]
  }
};

// Example v1.0 COE-style schema
const coeV1 = {
  "name": "Digital Transformation Readiness",
  "description": "Organizational digital transformation assessment",
  "sections": {
    "technology": {
      "name": "Technology Infrastructure",
      "groups": {
        "cloud_adoption": [
          {
            "value": 1,
            "title": "No cloud presence",
            "description": "Organization uses only on-premises infrastructure",
            "actions": ["Evaluate cloud providers", "Create cloud strategy"]
          },
          {
            "value": 2,
            "title": "Basic cloud usage",
            "description": "Limited cloud services in use",
            "suggestedActions": ["Expand cloud adoption", "Train staff on cloud technologies"],
            "resources": ["Cloud Migration Guide"]
          }
        ]
      }
    }
  }
};

async function demonstrateStandardization() {
  console.log('🔄 Schema Standardization Demo\n');
  
  // Test migration
  console.log('📈 Migrating GitHub Skills schema to v2.0...');
  const migratedGitHub = migrator.migrateToV2(githubSkillsV1, 'levels', {
    name: 'JavaScript Fundamentals Assessment',
    tags: ['javascript', 'programming', 'fundamentals']
  });
  
  console.log('📈 Migrating COE schema to v2.0...');
  const migratedCOE = migrator.migrateToV2(coeV1, 'options', {
    name: 'Digital Transformation Readiness Assessment',
    tags: ['digital-transformation', 'organizational', 'readiness']
  });

  // Test validation
  console.log('\n✅ Validating migrated schemas...');
  
  const githubValidation = validator.validateSchema(migratedGitHub);
  console.log(`GitHub Schema: ${githubValidation.isValid ? '✅ Valid' : '❌ Invalid'}`);
  console.log(`  - ${githubValidation.errors.length} errors, ${githubValidation.warnings.length} warnings`);
  console.log(`  - Completeness: ${githubValidation.summary.completenessScore}%`);
  
  const coeValidation = validator.validateSchema(migratedCOE);
  console.log(`COE Schema: ${coeValidation.isValid ? '✅ Valid' : '❌ Invalid'}`);
  console.log(`  - ${coeValidation.errors.length} errors, ${coeValidation.warnings.length} warnings`);
  console.log(`  - Completeness: ${coeValidation.summary.completenessScore}%`);

  // Show warnings if any
  if (githubValidation.warnings.length > 0) {
    console.log('\n⚠️  GitHub Schema Warnings:');
    githubValidation.warnings.forEach(warning => console.log(`   - ${warning}`));
  }
  
  if (coeValidation.warnings.length > 0) {
    console.log('\n⚠️  COE Schema Warnings:');
    coeValidation.warnings.forEach(warning => console.log(`   - ${warning}`));
  }

  // Show schema structures
  console.log('\n📋 Migrated Schema Summaries:');
  console.log(`GitHub: ${githubValidation.summary.sectionCount} sections, ${githubValidation.summary.levelCount} levels`);
  console.log(`COE: ${coeValidation.summary.sectionCount} sections, ${coeValidation.summary.optionCount} total options`);

  // Test batch validation
  console.log('\n🔍 Batch validation test...');
  const batchResults = validator.validateBatch([migratedGitHub, migratedCOE]);
  console.log(`Batch Results: ${batchResults.summary.validSchemas}/${batchResults.summary.totalSchemas} schemas valid`);
  console.log(`Average completeness: ${batchResults.summary.averageCompleteness.toFixed(1)}%`);

  // Save examples
  const examplesDir = path.join(__dirname, 'examples');
  if (!fs.existsSync(examplesDir)) {
    fs.mkdirSync(examplesDir);
  }

  fs.writeFileSync(
    path.join(examplesDir, 'migrated-github-skills-v2.json'), 
    JSON.stringify(migratedGitHub, null, 2)
  );
  
  fs.writeFileSync(
    path.join(examplesDir, 'migrated-coe-v2.json'), 
    JSON.stringify(migratedCOE, null, 2)
  );

  console.log('\n💾 Example files saved to examples/ directory');
  console.log('\n✨ Standardization framework ready for production use!');
}

// Run demo if called directly
if (require.main === module) {
  demonstrateStandardization().catch(console.error);
}

module.exports = { demonstrateStandardization };
