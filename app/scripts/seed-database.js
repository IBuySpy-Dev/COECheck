#!/usr/bin/env node
/**
 * Consolidated seed script for COECheck/Milepost.
 *
 * Dynamically discovers assessment types, UI definitions, and schemas
 * from app/config/assessment-types/  and seeds them into Cosmos DB
 * (production) or dev-fallback JSON files (development).
 *
 * Usage:
 *   node scripts/seed-database.js                   # seed everything
 *   node scripts/seed-database.js --type coecheck   # seed one type
 *   node scripts/seed-database.js --dry-run         # preview only
 *   node scripts/seed-database.js --ui-only         # UI definitions only
 *   node scripts/seed-database.js --schemas-only    # schemas only
 *   node scripts/seed-database.js --types-only      # assessment type metadata only
 */

const fs = require('fs');
const path = require('path');
const minimist = require('minimist');

// ── paths ──────────────────────────────────────────────────────────────────
const APP_ROOT = path.resolve(__dirname, '..');
const ASSESSMENT_TYPES_DIR = path.join(APP_ROOT, 'config', 'assessment-types');
const DEV_FALLBACK_DATA = path.join(APP_ROOT, 'config', 'dev-fallback', 'coecheck', 'data');
const DEV_FALLBACK_UI = path.join(APP_ROOT, 'config', 'dev-fallback', 'fallback-ui');

// ── helpers ────────────────────────────────────────────────────────────────

function loadEnv() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  let envFile = '.env';
  if (nodeEnv !== 'development') envFile = `.env.${nodeEnv}`;
  const envPath = path.resolve(APP_ROOT, envFile);
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
  }
}

/** Discover all assessment type directories. */
function discoverAssessmentTypes(filterType) {
  if (!fs.existsSync(ASSESSMENT_TYPES_DIR)) return [];
  const dirs = fs.readdirSync(ASSESSMENT_TYPES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);
  if (filterType) {
    return dirs.filter(d => d === filterType);
  }
  return dirs;
}

/** Discover all UI JSON files for a given assessment type. */
function discoverUIFiles(typeName) {
  const uiDir = path.join(ASSESSMENT_TYPES_DIR, typeName, 'ui');
  if (!fs.existsSync(uiDir)) return [];
  return fs.readdirSync(uiDir)
    .filter(f => f.endsWith('.json'))
    .map(f => ({
      file: path.join(uiDir, f),
      id: `${typeName}:${path.basename(f, '.json')}`,
      pageKey: path.basename(f, '.json'),
      assessmentType: typeName,
    }));
}

/** Discover schema files for a given assessment type. */
function discoverSchemaFiles(typeName) {
  const schemaDir = path.join(ASSESSMENT_TYPES_DIR, typeName, 'schemas');
  if (!fs.existsSync(schemaDir)) return [];
  return fs.readdirSync(schemaDir)
    .filter(f => f.endsWith('.json'))
    .map(f => ({
      file: path.join(schemaDir, f),
      id: `${typeName}:${path.basename(f, '.json')}`,
      schemaName: path.basename(f, '.json'),
      assessmentType: typeName,
    }));
}

/** Build assessment type metadata from its directory contents. */
function buildAssessmentTypeMeta(typeName) {
  // Check for data/goals markdown
  const dataDir = path.join(ASSESSMENT_TYPES_DIR, typeName, 'data');
  const schemasDir = path.join(ASSESSMENT_TYPES_DIR, typeName, 'schemas');

  const meta = {
    id: typeName,
    directoryExists: true,
    hasSchemas: fs.existsSync(schemasDir) && fs.readdirSync(schemasDir).filter(f => f.endsWith('.json')).length > 0,
    hasUI: fs.existsSync(path.join(ASSESSMENT_TYPES_DIR, typeName, 'ui')),
    hasData: fs.existsSync(dataDir),
  };

  // Try to read schema to extract section info
  const schemaPath = path.join(schemasDir, 'schema.json');
  if (fs.existsSync(schemaPath)) {
    try {
      const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
      if (schema.values) {
        meta.sections = Object.keys(schema.values).map(key => ({
          key,
          title: key.charAt(0).toUpperCase() + key.slice(1),
        }));
      }
      meta.schemaVersion = schema.version || 1;
    } catch { /* ignore parse errors */ }
  }

  return meta;
}

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    console.error(`  ⚠️  Could not read ${filePath}: ${err.message}`);
    return null;
  }
}

function writeJsonSafe(filePath, data) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// ── Dev-mode seed (writes to JSON files) ───────────────────────────────────

async function seedDev(types, opts) {
  const summary = { uiDefinitions: 0, schemas: 0, assessmentTypes: 0 };

  // Seed UI definitions
  if (!opts.schemasOnly && !opts.typesOnly) {
    console.log('\n📄 Seeding UI definitions (dev-fallback)...');
    for (const typeName of types) {
      const uiFiles = discoverUIFiles(typeName);
      for (const ui of uiFiles) {
        const content = readJsonSafe(ui.file);
        if (!content) continue;
        const targetPath = path.join(DEV_FALLBACK_UI, `${ui.assessmentType}-${ui.pageKey}.json`);
        if (opts.dryRun) {
          console.log(`  [DRY-RUN] Would write ${targetPath}`);
        } else {
          writeJsonSafe(targetPath, content);
          console.log(`  ✅ ${ui.assessmentType}/${ui.pageKey}`);
        }
        summary.uiDefinitions++;
      }
    }
  }

  // Seed schemas
  if (!opts.uiOnly && !opts.typesOnly) {
    console.log('\n📐 Seeding schemas (dev-fallback)...');
    for (const typeName of types) {
      const schemaFiles = discoverSchemaFiles(typeName);
      for (const sf of schemaFiles) {
        const content = readJsonSafe(sf.file);
        if (!content) continue;
        if (opts.dryRun) {
          console.log(`  [DRY-RUN] Would register schema ${sf.assessmentType}/${sf.schemaName}`);
        } else {
          console.log(`  ✅ ${sf.assessmentType}/${sf.schemaName}`);
        }
        summary.schemas++;
      }
    }
  }

  // Seed assessment type metadata
  if (!opts.uiOnly && !opts.schemasOnly) {
    console.log('\n📋 Seeding assessment type metadata (dev-fallback)...');
    const existingTypes = readJsonSafe(path.join(DEV_FALLBACK_DATA, 'assessment-types.json')) || [];

    for (const typeName of types) {
      const meta = buildAssessmentTypeMeta(typeName);
      const existingIdx = existingTypes.findIndex(t => t.id === typeName);

      if (existingIdx >= 0) {
        // Upsert: merge new meta into existing
        existingTypes[existingIdx] = { ...existingTypes[existingIdx], ...meta, id: typeName };
        if (opts.dryRun) {
          console.log(`  [DRY-RUN] Would update ${typeName}`);
        } else {
          console.log(`  ✅ Updated ${typeName}`);
        }
      } else {
        // Create new entry with sensible defaults
        existingTypes.push({
          id: typeName,
          title: typeName.charAt(0).toUpperCase() + typeName.slice(1) + ' Assessment',
          description: `Assessment type: ${typeName}`,
          schema: `${typeName}/schemas/schema.json`,
          isDefault: false,
          isActive: true,
          created: new Date().toISOString(),
          creator: 'seed-script',
          sections: meta.sections || [],
          ...meta,
        });
        if (opts.dryRun) {
          console.log(`  [DRY-RUN] Would create ${typeName}`);
        } else {
          console.log(`  ✅ Created ${typeName}`);
        }
      }
      summary.assessmentTypes++;
    }

    if (!opts.dryRun) {
      writeJsonSafe(path.join(DEV_FALLBACK_DATA, 'assessment-types.json'), existingTypes);
    }
  }

  return summary;
}

// ── Production seed (writes to Cosmos DB) ──────────────────────────────────

async function seedProduction(types, opts) {
  const CosmosConnectionManager = require(path.join(APP_ROOT, 'config', 'cosmos-connection-manager'));
  const cosmosManager = new CosmosConnectionManager();
  await cosmosManager.getClient();

  const summary = { uiDefinitions: 0, schemas: 0, assessmentTypes: 0 };

  // Seed UI definitions
  if (!opts.schemasOnly && !opts.typesOnly) {
    console.log('\n📄 Seeding UI definitions (Cosmos DB)...');
    for (const typeName of types) {
      const uiFiles = discoverUIFiles(typeName);
      for (const ui of uiFiles) {
        const content = readJsonSafe(ui.file);
        if (!content) continue;

        const document = {
          id: ui.id,
          type: 'ui-definition',
          pageKey: ui.pageKey,
          assessmentType: ui.assessmentType,
          ...content,
          _ts: Math.floor(Date.now() / 1000),
        };

        if (opts.dryRun) {
          console.log(`  [DRY-RUN] Would upsert UI ${ui.id}`);
        } else {
          await cosmosManager.upsertDocument('UIDefinitions', ui.id, document);
          console.log(`  ✅ ${ui.id}`);
        }
        summary.uiDefinitions++;
      }
    }
  }

  // Seed schemas
  if (!opts.uiOnly && !opts.typesOnly) {
    console.log('\n📐 Seeding schemas (Cosmos DB)...');
    for (const typeName of types) {
      const schemaFiles = discoverSchemaFiles(typeName);
      for (const sf of schemaFiles) {
        const content = readJsonSafe(sf.file);
        if (!content) continue;

        const document = {
          id: sf.id,
          type: 'schema',
          schemaName: sf.schemaName,
          assessmentType: sf.assessmentType,
          ...content,
          _ts: Math.floor(Date.now() / 1000),
        };

        if (opts.dryRun) {
          console.log(`  [DRY-RUN] Would upsert schema ${sf.id}`);
        } else {
          await cosmosManager.upsertDocument('Schema', sf.id, document);
          console.log(`  ✅ ${sf.id}`);
        }
        summary.schemas++;
      }
    }
  }

  // Seed assessment type metadata
  if (!opts.uiOnly && !opts.schemasOnly) {
    console.log('\n📋 Seeding assessment type metadata (Cosmos DB)...');
    for (const typeName of types) {
      const meta = buildAssessmentTypeMeta(typeName);

      // Check if an assessment-types.json exists in the type's data dir
      const typeDataFile = path.join(DEV_FALLBACK_DATA, 'assessment-types.json');
      const allTypes = readJsonSafe(typeDataFile) || [];
      const existingDef = allTypes.find(t => t.id === typeName);

      const document = {
        id: typeName,
        type: 'assessment-type',
        title: existingDef?.title || (typeName.charAt(0).toUpperCase() + typeName.slice(1) + ' Assessment'),
        description: existingDef?.description || `Assessment type: ${typeName}`,
        schema: `${typeName}/schemas/schema.json`,
        isDefault: existingDef?.isDefault || false,
        isActive: existingDef?.isActive !== undefined ? existingDef.isActive : true,
        created: existingDef?.created || new Date().toISOString(),
        creator: existingDef?.creator || 'seed-script',
        sections: existingDef?.sections || meta.sections || [],
        _ts: Math.floor(Date.now() / 1000),
      };

      if (opts.dryRun) {
        console.log(`  [DRY-RUN] Would upsert type ${typeName}`);
      } else {
        await cosmosManager.upsertDocument('AssessmentTypes', typeName, document);
        console.log(`  ✅ ${typeName}`);
      }
      summary.assessmentTypes++;
    }
  }

  return summary;
}

// ── Exported entry point (also used by admin API) ──────────────────────────

async function runSeed(opts = {}) {
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

  const filterType = opts.type || null;
  const types = discoverAssessmentTypes(filterType);

  if (types.length === 0) {
    console.log('⚠️  No assessment types found' + (filterType ? ` matching "${filterType}"` : ''));
    return { uiDefinitions: 0, schemas: 0, assessmentTypes: 0, mode: isDevMode ? 'dev' : 'production' };
  }

  console.log(`\n🌱 Seeding ${types.length} assessment type(s): ${types.join(', ')}`);
  console.log(`   Mode: ${isDevMode ? 'development (JSON files)' : 'production (Cosmos DB)'}`);
  if (opts.dryRun) console.log('   🔍 DRY RUN — no changes will be made');

  const summary = isDevMode
    ? await seedDev(types, opts)
    : await seedProduction(types, opts);

  summary.mode = isDevMode ? 'dev' : 'production';

  console.log('\n── Seed Summary ─────────────────────────────');
  console.log(`  UI Definitions : ${summary.uiDefinitions}`);
  console.log(`  Schemas        : ${summary.schemas}`);
  console.log(`  Assessment Types: ${summary.assessmentTypes}`);
  console.log(`  Mode           : ${summary.mode}`);
  if (opts.dryRun) console.log('  ⚠️  Dry run — nothing was written');
  console.log('──────────────────────────────────────────────\n');

  return summary;
}

// ── CLI entry point ────────────────────────────────────────────────────────

if (require.main === module) {
  loadEnv();

  const args = minimist(process.argv.slice(2), {
    string: ['type'],
    boolean: ['dry-run', 'ui-only', 'schemas-only', 'types-only', 'help'],
    alias: { t: 'type', d: 'dry-run', h: 'help' },
  });

  if (args.help) {
    console.log(`
Usage: node scripts/seed-database.js [options]

Options:
  --type, -t <name>   Seed only the specified assessment type
  --dry-run, -d       Preview what would be seeded without writing
  --ui-only           Seed only UI definitions
  --schemas-only      Seed only schemas
  --types-only        Seed only assessment type metadata
  --help, -h          Show this help
`);
    process.exit(0);
  }

  runSeed({
    type: args.type,
    dryRun: args['dry-run'],
    uiOnly: args['ui-only'],
    schemasOnly: args['schemas-only'],
    typesOnly: args['types-only'],
  })
    .then(() => process.exit(0))
    .catch(err => {
      console.error('❌ Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { runSeed, discoverAssessmentTypes, discoverUIFiles, discoverSchemaFiles };
