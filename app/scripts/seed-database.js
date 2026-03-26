#!/usr/bin/env node
/**
 * Consolidated seed script for COECheck/NextRung.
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

// ── logger ─────────────────────────────────────────────────────────────────
// Use Winston when available (running inside app context), fall back to
// a console-based shim when running standalone (e.g. CI or direct CLI).
let _logger;
function getLogger() {
  if (_logger) return _logger;
  try {
    const { logger } = require('../utility/logger');
    _logger = logger;
  } catch {
    _logger = {
      info: (msg, meta) => console.log(msg, meta || ''),
      warn: (msg, meta) => console.warn(msg, meta || ''),
      error: (msg, meta) => console.error(msg, meta || ''),
    };
  }
  return _logger;
}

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
  const dataDir = path.join(ASSESSMENT_TYPES_DIR, typeName, 'data');
  const schemasDir = path.join(ASSESSMENT_TYPES_DIR, typeName, 'schemas');

  const meta = {
    id: typeName,
    directoryExists: true,
    hasSchemas: fs.existsSync(schemasDir) && fs.readdirSync(schemasDir).filter(f => f.endsWith('.json')).length > 0,
    hasUI: fs.existsSync(path.join(ASSESSMENT_TYPES_DIR, typeName, 'ui')),
    hasData: fs.existsSync(dataDir),
  };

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
    getLogger().warn('Could not read JSON file', { file: filePath, error: err.message });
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
  const log = getLogger();
  const summary = { uiDefinitions: 0, schemas: 0, assessmentTypes: 0 };
  const seeded = [];
  const errors = [];

  for (const typeName of types) {
    try {
      let typeSeeded = false;

      // Seed UI definitions
      if (!opts.schemasOnly && !opts.typesOnly) {
        const uiFiles = discoverUIFiles(typeName);
        for (const ui of uiFiles) {
          const content = readJsonSafe(ui.file);
          if (!content) continue;
          const targetPath = path.join(DEV_FALLBACK_UI, `${ui.assessmentType}-${ui.pageKey}.json`);
          if (opts.dryRun) {
            log.info('Dry-run: would write UI definition', { type: typeName, pageKey: ui.pageKey });
          } else {
            writeJsonSafe(targetPath, content);
            log.info('Seeded UI definition', { type: typeName, pageKey: ui.pageKey });
          }
          summary.uiDefinitions++;
          typeSeeded = true;
        }
      }

      // Seed schemas
      if (!opts.uiOnly && !opts.typesOnly) {
        const schemaFiles = discoverSchemaFiles(typeName);
        for (const sf of schemaFiles) {
          const content = readJsonSafe(sf.file);
          if (!content) continue;
          if (opts.dryRun) {
            log.info('Dry-run: would seed schema', { type: typeName, schema: sf.schemaName });
          } else {
            log.info('Seeded schema', { type: typeName, schema: sf.schemaName });
          }
          summary.schemas++;
          typeSeeded = true;
        }
      }

      // Seed assessment type metadata
      if (!opts.uiOnly && !opts.schemasOnly) {
        const meta = buildAssessmentTypeMeta(typeName);
        const typesFilePath = path.join(DEV_FALLBACK_DATA, 'assessment-types.json');
        const existingTypes = readJsonSafe(typesFilePath) || [];
        const existingIdx = existingTypes.findIndex(t => t.id === typeName);

        if (existingIdx >= 0) {
          existingTypes[existingIdx] = { ...existingTypes[existingIdx], ...meta, id: typeName };
          log.info(opts.dryRun ? 'Dry-run: would update type' : 'Updated assessment type', { type: typeName });
        } else {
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
          log.info(opts.dryRun ? 'Dry-run: would create type' : 'Created assessment type', { type: typeName });
        }

        if (!opts.dryRun) {
          writeJsonSafe(typesFilePath, existingTypes);
        }
        summary.assessmentTypes++;
        typeSeeded = true;
      }

      if (typeSeeded) seeded.push(typeName);
    } catch (err) {
      log.error('Failed to seed assessment type', { type: typeName, error: err.message });
      errors.push({ type: typeName, error: err.message });
    }
  }

  return { ...summary, seeded, errors };
}

// ── Production seed (writes to Cosmos DB) ──────────────────────────────────

async function seedProduction(types, opts) {
  const log = getLogger();
  const CosmosConnectionManager = require(path.join(APP_ROOT, 'config', 'cosmos-connection-manager'));
  const cosmosManager = new CosmosConnectionManager();
  await cosmosManager.getClient();

  const summary = { uiDefinitions: 0, schemas: 0, assessmentTypes: 0 };
  const seeded = [];
  const errors = [];

  for (const typeName of types) {
    try {
      let typeSeeded = false;

      // Seed UI definitions
      if (!opts.schemasOnly && !opts.typesOnly) {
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
            log.info('Dry-run: would upsert UI definition', { id: ui.id });
          } else {
            await cosmosManager.upsertDocument('UIDefinitions', ui.id, document);
            log.info('Seeded UI definition', { id: ui.id });
          }
          summary.uiDefinitions++;
          typeSeeded = true;
        }
      }

      // Seed schemas
      if (!opts.uiOnly && !opts.typesOnly) {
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
            log.info('Dry-run: would upsert schema', { id: sf.id });
          } else {
            await cosmosManager.upsertDocument('Schema', sf.id, document);
            log.info('Seeded schema', { id: sf.id });
          }
          summary.schemas++;
          typeSeeded = true;
        }
      }

      // Seed assessment type metadata
      if (!opts.uiOnly && !opts.schemasOnly) {
        const meta = buildAssessmentTypeMeta(typeName);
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
          log.info('Dry-run: would upsert assessment type', { type: typeName });
        } else {
          await cosmosManager.upsertDocument('AssessmentTypes', typeName, document);
          log.info('Seeded assessment type', { type: typeName });
        }
        summary.assessmentTypes++;
        typeSeeded = true;
      }

      if (typeSeeded) seeded.push(typeName);
    } catch (err) {
      log.error('Failed to seed assessment type', { type: typeName, error: err.message });
      errors.push({ type: typeName, error: err.message });
    }
  }

  return { ...summary, seeded, errors };
}

// ── Seed status — report what is currently seeded ──────────────────────────

async function getSeedStatus() {
  const log = getLogger();
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';
  const allTypes = discoverAssessmentTypes();

  const status = {
    mode: isDevMode ? 'dev' : 'production',
    discoveredTypes: allTypes,
    seededTypes: [],
    typeDetails: {},
  };

  for (const typeName of allTypes) {
    const uiFiles = discoverUIFiles(typeName);
    const schemaFiles = discoverSchemaFiles(typeName);
    const meta = buildAssessmentTypeMeta(typeName);

    const detail = {
      hasSchemas: meta.hasSchemas,
      hasUI: meta.hasUI,
      hasData: meta.hasData,
      uiFileCount: uiFiles.length,
      schemaFileCount: schemaFiles.length,
    };

    if (isDevMode) {
      // Check if the type appears in the dev-fallback assessment-types.json
      const typesFilePath = path.join(DEV_FALLBACK_DATA, 'assessment-types.json');
      const existingTypes = readJsonSafe(typesFilePath) || [];
      detail.isSeeded = existingTypes.some(t => t.id === typeName);
    } else {
      // In production we report based on discovery; actual Cosmos state
      // requires a connection, so we flag as "discovered" without querying.
      detail.isSeeded = meta.hasSchemas || meta.hasUI;
    }

    if (detail.isSeeded) status.seededTypes.push(typeName);
    status.typeDetails[typeName] = detail;
  }

  log.info('Seed status checked', { discovered: allTypes.length, seeded: status.seededTypes.length });
  return status;
}

// ── Exported entry point (also used by admin API) ──────────────────────────

async function runSeed(opts = {}) {
  const log = getLogger();
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

  const filterType = opts.type || null;
  const types = discoverAssessmentTypes(filterType);

  if (types.length === 0) {
    log.warn('No assessment types found', { filter: filterType || 'none' });
    return {
      uiDefinitions: 0, schemas: 0, assessmentTypes: 0,
      seeded: [], errors: [],
      mode: isDevMode ? 'dev' : 'production',
    };
  }

  log.info('Starting seed', { types, count: types.length, mode: isDevMode ? 'dev' : 'production', dryRun: !!opts.dryRun });

  const summary = isDevMode
    ? await seedDev(types, opts)
    : await seedProduction(types, opts);

  summary.mode = isDevMode ? 'dev' : 'production';

  log.info('Seed complete', {
    uiDefinitions: summary.uiDefinitions,
    schemas: summary.schemas,
    assessmentTypes: summary.assessmentTypes,
    seeded: summary.seeded,
    errors: summary.errors,
    dryRun: !!opts.dryRun,
  });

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
    .then(summary => {
      if (summary.errors.length > 0) {
        process.exit(1);
      }
      process.exit(0);
    })
    .catch(err => {
      getLogger().error('Seed failed', { error: err.message, stack: err.stack });
      process.exit(1);
    });
}

module.exports = {
  runSeed,
  getSeedStatus,
  discoverAssessmentTypes,
  discoverUIFiles,
  discoverSchemaFiles,
  buildAssessmentTypeMeta,
  // Exposed for testing
  _paths: { APP_ROOT, ASSESSMENT_TYPES_DIR, DEV_FALLBACK_DATA, DEV_FALLBACK_UI },
};
