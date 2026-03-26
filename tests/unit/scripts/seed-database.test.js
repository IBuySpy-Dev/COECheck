/**
 * Tests for the consolidated seed-database script.
 *
 * Mocks the file system so no real files are read/written.
 */

const path = require('path');

// ── Mock fs before requiring the module under test ─────────────────────────
jest.mock('fs');
const fs = require('fs');

// Suppress Winston output during tests
jest.mock('../../../app/utility/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

// ── Helpers ────────────────────────────────────────────────────────────────

const KNOWN_TYPES = [
  'appseskills',
  'azureseskills',
  'coecheck',
  'dataseskills',
  'devproductivity',
  'ghskills',
  'infraeskills',
  'semanagerskills',
];

/**
 * Build a mock fs tree.
 * - The assessment-types directory contains all 8 types as sub-directories.
 * - Each type has schemas/schema.json and ui/dashboard-ui.json.
 * - dev-fallback/coecheck/data/assessment-types.json exists with an empty array.
 */
function buildMockFs() {
  const typeDirent = (name) => ({ name, isDirectory: () => true });

  // Map of paths to fs behaviour
  const existingPaths = new Set();
  const fileContents = {};

  // Root assessment-types dir
  const assessmentTypesDir = path.join(
    path.resolve(__dirname, '../../../app'),
    'config',
    'assessment-types'
  );
  existingPaths.add(assessmentTypesDir);

  for (const t of KNOWN_TYPES) {
    const typeDir = path.join(assessmentTypesDir, t);
    const schemasDir = path.join(typeDir, 'schemas');
    const uiDir = path.join(typeDir, 'ui');
    const dataDir = path.join(typeDir, 'data');

    existingPaths.add(typeDir);
    existingPaths.add(schemasDir);
    existingPaths.add(uiDir);
    existingPaths.add(dataDir);

    // Schema file
    const schemaPath = path.join(schemasDir, 'schema.json');
    existingPaths.add(schemaPath);
    fileContents[schemaPath] = JSON.stringify({ version: 1, values: { section1: {} } });

    // UI file
    const uiPath = path.join(uiDir, 'dashboard-ui.json');
    fileContents[uiPath] = JSON.stringify({ title: `${t} dashboard` });
  }

  // dev-fallback assessment-types.json
  const devFallbackData = path.join(
    path.resolve(__dirname, '../../../app'),
    'config',
    'dev-fallback',
    'coecheck',
    'data'
  );
  existingPaths.add(devFallbackData);
  const atFile = path.join(devFallbackData, 'assessment-types.json');
  existingPaths.add(atFile);
  fileContents[atFile] = JSON.stringify([]);

  // Also add fallback-ui dir
  const fallbackUi = path.join(
    path.resolve(__dirname, '../../../app'),
    'config',
    'dev-fallback',
    'fallback-ui'
  );
  existingPaths.add(fallbackUi);

  // Wire up mock fs
  fs.existsSync.mockImplementation((p) => {
    const normed = path.resolve(p);
    return existingPaths.has(normed) || fileContents[normed] !== undefined;
  });

  fs.readdirSync.mockImplementation((p, opts) => {
    const normed = path.resolve(p);
    if (normed === assessmentTypesDir) {
      if (opts && opts.withFileTypes) {
        return KNOWN_TYPES.map(typeDirent);
      }
      return [...KNOWN_TYPES];
    }
    // schemas dir
    for (const t of KNOWN_TYPES) {
      if (normed === path.join(assessmentTypesDir, t, 'schemas')) {
        return ['schema.json'];
      }
      if (normed === path.join(assessmentTypesDir, t, 'ui')) {
        return ['dashboard-ui.json'];
      }
    }
    return [];
  });

  fs.readFileSync.mockImplementation((p, _enc) => {
    const normed = path.resolve(p);
    if (fileContents[normed] !== undefined) return fileContents[normed];
    const err = new Error(`ENOENT: no such file or directory, open '${p}'`);
    err.code = 'ENOENT';
    throw err;
  });

  fs.writeFileSync.mockImplementation(() => {});
  fs.mkdirSync.mockImplementation(() => {});
}

// ── Require module under test AFTER mocks are in place ─────────────────────

let seedDb;

beforeAll(() => {
  buildMockFs();
  // Clear module cache to ensure fresh import with mocked fs
  delete require.cache[require.resolve('../../../app/scripts/seed-database')];
  seedDb = require('../../../app/scripts/seed-database');
});

beforeEach(() => {
  jest.clearAllMocks();
  buildMockFs();
  process.env.NODE_ENV = 'development';
});

// ── Tests ──────────────────────────────────────────────────────────────────

describe('seed-database', () => {
  describe('discoverAssessmentTypes', () => {
    test('discovers all 8 assessment types', () => {
      const types = seedDb.discoverAssessmentTypes();
      expect(types).toHaveLength(8);
      expect(types.sort()).toEqual(KNOWN_TYPES.sort());
    });

    test('returns exact type when filtered', () => {
      const types = seedDb.discoverAssessmentTypes('coecheck');
      expect(types).toEqual(['coecheck']);
    });

    test('returns empty array for non-existent filter', () => {
      const types = seedDb.discoverAssessmentTypes('nonexistent');
      expect(types).toEqual([]);
    });

    test('returns empty when assessment-types directory missing', () => {
      fs.existsSync.mockReturnValue(false);
      const types = seedDb.discoverAssessmentTypes();
      expect(types).toEqual([]);
    });
  });

  describe('discoverUIFiles', () => {
    test('discovers UI files for a type', () => {
      const files = seedDb.discoverUIFiles('coecheck');
      expect(files.length).toBeGreaterThan(0);
      expect(files[0]).toHaveProperty('id', 'coecheck:dashboard-ui');
      expect(files[0]).toHaveProperty('pageKey', 'dashboard-ui');
      expect(files[0]).toHaveProperty('assessmentType', 'coecheck');
    });
  });

  describe('discoverSchemaFiles', () => {
    test('discovers schema files for a type', () => {
      const files = seedDb.discoverSchemaFiles('ghskills');
      expect(files.length).toBeGreaterThan(0);
      expect(files[0]).toHaveProperty('id', 'ghskills:schema');
      expect(files[0]).toHaveProperty('schemaName', 'schema');
      expect(files[0]).toHaveProperty('assessmentType', 'ghskills');
    });
  });

  describe('buildAssessmentTypeMeta', () => {
    test('builds metadata for a type with schema', () => {
      const meta = seedDb.buildAssessmentTypeMeta('coecheck');
      expect(meta.id).toBe('coecheck');
      expect(meta.directoryExists).toBe(true);
      expect(meta.hasSchemas).toBe(true);
      expect(meta.hasUI).toBe(true);
      expect(meta.hasData).toBe(true);
      expect(meta.schemaVersion).toBe(1);
      expect(meta.sections).toEqual([{ key: 'section1', title: 'Section1' }]);
    });
  });

  describe('runSeed – dry-run mode', () => {
    test('does not write any files in dry-run', async () => {
      const summary = await seedDb.runSeed({ dryRun: true });

      expect(summary.mode).toBe('dev');
      expect(summary.dryRun).toBeUndefined(); // dryRun is an input opt, not in output
      expect(summary.seeded).toEqual(expect.any(Array));
      expect(summary.errors).toEqual([]);
      // writeFileSync should not be called
      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    test('dry-run reports all 8 types as seeded', async () => {
      const summary = await seedDb.runSeed({ dryRun: true });
      expect(summary.seeded.sort()).toEqual(KNOWN_TYPES.sort());
      expect(summary.assessmentTypes).toBe(8);
    });
  });

  describe('runSeed – dev mode', () => {
    test('seeds all types and returns seeded array', async () => {
      const summary = await seedDb.runSeed({});

      expect(summary.mode).toBe('dev');
      expect(summary.seeded.sort()).toEqual(KNOWN_TYPES.sort());
      expect(summary.errors).toEqual([]);
      expect(summary.uiDefinitions).toBe(8);     // 1 UI file per type × 8 types
      expect(summary.schemas).toBe(8);            // 1 schema per type × 8 types
      expect(summary.assessmentTypes).toBe(8);
    });

    test('writes assessment-types.json', async () => {
      await seedDb.runSeed({});
      expect(fs.writeFileSync).toHaveBeenCalled();
    });
  });

  describe('runSeed – single type', () => {
    test('seeds only the specified type', async () => {
      const summary = await seedDb.runSeed({ type: 'coecheck' });

      expect(summary.seeded).toEqual(['coecheck']);
      expect(summary.uiDefinitions).toBe(1);
      expect(summary.schemas).toBe(1);
      expect(summary.assessmentTypes).toBe(1);
    });

    test('returns empty when type not found', async () => {
      const summary = await seedDb.runSeed({ type: 'nonexistent' });

      expect(summary.seeded).toEqual([]);
      expect(summary.errors).toEqual([]);
      expect(summary.uiDefinitions).toBe(0);
    });
  });

  describe('runSeed – filter flags', () => {
    test('uiOnly seeds only UI definitions', async () => {
      const summary = await seedDb.runSeed({ uiOnly: true });

      expect(summary.uiDefinitions).toBe(8);
      expect(summary.schemas).toBe(0);
      expect(summary.assessmentTypes).toBe(0);
    });

    test('schemasOnly seeds only schemas', async () => {
      const summary = await seedDb.runSeed({ schemasOnly: true });

      expect(summary.uiDefinitions).toBe(0);
      expect(summary.schemas).toBe(8);
      expect(summary.assessmentTypes).toBe(0);
    });

    test('typesOnly seeds only assessment type metadata', async () => {
      const summary = await seedDb.runSeed({ typesOnly: true });

      expect(summary.uiDefinitions).toBe(0);
      expect(summary.schemas).toBe(0);
      expect(summary.assessmentTypes).toBe(8);
    });
  });

  describe('runSeed – error handling', () => {
    test('collects errors per type without aborting', async () => {
      // Make readFileSync throw for one specific type's schema
      const origReadFile = fs.readFileSync.getMockImplementation();
      fs.readFileSync.mockImplementation((p, enc) => {
        if (typeof p === 'string' && p.includes('coecheck') && p.includes('schema.json') && p.includes('schemas')) {
          throw new Error('Simulated read error');
        }
        return origReadFile(p, enc);
      });

      const summary = await seedDb.runSeed({});

      // Other 7 types should still be seeded (coecheck may partially fail)
      expect(summary.seeded.length).toBeGreaterThanOrEqual(7);
      expect(summary.seeded.length + summary.errors.length).toBeLessThanOrEqual(8);
    });
  });

  describe('getSeedStatus', () => {
    test('returns status for all discovered types', async () => {
      const status = await seedDb.getSeedStatus();

      expect(status.mode).toBe('dev');
      expect(status.discoveredTypes.sort()).toEqual(KNOWN_TYPES.sort());
      expect(Object.keys(status.typeDetails)).toHaveLength(8);

      for (const t of KNOWN_TYPES) {
        expect(status.typeDetails[t]).toHaveProperty('hasSchemas');
        expect(status.typeDetails[t]).toHaveProperty('hasUI');
        expect(status.typeDetails[t]).toHaveProperty('uiFileCount');
        expect(status.typeDetails[t]).toHaveProperty('schemaFileCount');
      }
    });
  });

  describe('module exports', () => {
    test('exports all required functions', () => {
      expect(typeof seedDb.runSeed).toBe('function');
      expect(typeof seedDb.getSeedStatus).toBe('function');
      expect(typeof seedDb.discoverAssessmentTypes).toBe('function');
      expect(typeof seedDb.discoverUIFiles).toBe('function');
      expect(typeof seedDb.discoverSchemaFiles).toBe('function');
      expect(typeof seedDb.buildAssessmentTypeMeta).toBe('function');
    });

    test('exposes path constants for verification', () => {
      expect(seedDb._paths).toBeDefined();
      expect(seedDb._paths.ASSESSMENT_TYPES_DIR).toContain('assessment-types');
    });
  });
});
