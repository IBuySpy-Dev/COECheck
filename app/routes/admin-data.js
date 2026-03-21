const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { runSeed, discoverAssessmentTypes, discoverUIFiles, discoverSchemaFiles } = require('../scripts/seed-database');

const DEV_FALLBACK_DATA = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data');

// ── Middleware: require admin role ──────────────────────────────────────────

function requireAdmin(req, res, next) {
  // In development mode, allow all requests
  if (process.env.NODE_ENV === 'development') return next();

  const roles = req.user?.roles || [];
  if (!roles.includes('Assessment.Admin')) {
    return res.status(403).json({ error: 'Admin role required' });
  }
  next();
}

// Apply admin check to all routes in this router
router.use(requireAdmin);

// ── GET /api/admin/database-status ─────────────────────────────────────────

router.get('/database-status', async (_req, res) => {
  try {
    const isDevMode = (process.env.NODE_ENV || 'development') === 'development';
    const types = discoverAssessmentTypes();

    if (isDevMode) {
      // Count from dev-fallback JSON files
      const assessmentTypesFile = path.join(DEV_FALLBACK_DATA, 'assessment-types.json');
      const assessmentsFile = path.join(DEV_FALLBACK_DATA, 'assessments.json');
      const groupsFile = path.join(DEV_FALLBACK_DATA, 'groups.json');

      const readCount = (file) => {
        try {
          const data = JSON.parse(fs.readFileSync(file, 'utf8'));
          return Array.isArray(data) ? data.length : 0;
        } catch { return 0; }
      };

      // Count UI definitions across all types
      let uiCount = 0;
      let schemaCount = 0;
      for (const t of types) {
        uiCount += discoverUIFiles(t).length;
        schemaCount += discoverSchemaFiles(t).length;
      }

      return res.json({
        mode: 'development',
        collections: {
          assessmentTypes: { count: readCount(assessmentTypesFile) },
          assessments: { count: readCount(assessmentsFile) },
          groups: { count: readCount(groupsFile) },
          uiDefinitions: { count: uiCount },
          schemas: { count: schemaCount },
        },
        discoveredTypes: types,
      });
    }

    // Production mode — query Cosmos DB
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();

    const countQuery = { query: 'SELECT VALUE COUNT(1) FROM c' };
    const collections = ['AssessmentTypes', 'Assessments', 'Groups', 'UIDefinitions', 'Schema'];
    const counts = {};

    for (const col of collections) {
      try {
        const result = await cosmosManager.queryDocuments(col, countQuery);
        counts[col] = { count: result[0] || 0 };
      } catch {
        counts[col] = { count: 0, error: 'Collection may not exist' };
      }
    }

    return res.json({
      mode: 'production',
      collections: counts,
      discoveredTypes: types,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get database status', details: err.message });
  }
});

// ── POST /api/admin/seed ───────────────────────────────────────────────────

router.post('/seed', async (req, res) => {
  try {
    const { type, dryRun } = req.body || {};
    const summary = await runSeed({ type, dryRun: !!dryRun });
    return res.json({ message: 'Seed completed', summary });
  } catch (err) {
    return res.status(500).json({ error: 'Seed failed', details: err.message });
  }
});

// ── POST /api/admin/seed/assessment-types ──────────────────────────────────

router.post('/seed/assessment-types', async (req, res) => {
  try {
    const { type, dryRun } = req.body || {};
    const summary = await runSeed({ type, dryRun: !!dryRun, typesOnly: true });
    return res.json({ message: 'Assessment types seeded', summary });
  } catch (err) {
    return res.status(500).json({ error: 'Seed assessment types failed', details: err.message });
  }
});

// ── POST /api/admin/seed/ui-definitions ────────────────────────────────────

router.post('/seed/ui-definitions', async (req, res) => {
  try {
    const { type, dryRun } = req.body || {};
    const summary = await runSeed({ type, dryRun: !!dryRun, uiOnly: true });
    return res.json({ message: 'UI definitions seeded', summary });
  } catch (err) {
    return res.status(500).json({ error: 'Seed UI definitions failed', details: err.message });
  }
});

// ── POST /api/admin/reset-defaults ─────────────────────────────────────────

router.post('/reset-defaults', async (req, res) => {
  try {
    // Full reseed with all types
    const summary = await runSeed({});
    return res.json({ message: 'Database reset to defaults', summary });
  } catch (err) {
    return res.status(500).json({ error: 'Reset failed', details: err.message });
  }
});

// ── GET /api/admin/app-insights-status ──────────────────────────────────────

router.get('/app-insights-status', async (_req, res) => {
  res.json({
    configured: !!process.env.APPLICATIONINSIGHTS_CONNECTION_STRING,
    instrumentationKey: process.env.APPINSIGHTS_INSTRUMENTATIONKEY ? '***configured***' : null,
  });
});

module.exports = router;
