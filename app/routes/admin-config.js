const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { validate, schemas } = require('../middleware/schema-validator');

const CONFIG_FILE = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'system-config.json');

const DEFAULT_CONFIG = {
  display: {
    appName: 'NextRung',
    tagline: 'Maturity Assessment Platform',
    logoUrl: '',
    primaryColor: '#1976d2',
    defaultViewMode: 'card',
  },
  features: {
    enableAIAssistant: false,
    enableGroupAssessments: false,
    enableExport: true,
    enablePrintPreview: true,
    maxAssessmentsPerUser: 0,
  },
  assessment: {
    defaultLevelDisplay: 'descriptive',
    showScoreNumbers: true,
    allowSelfAssessment: true,
    requireApproval: false,
    allowEditCompleted: false,
  },
};

const VALID_SECTIONS = Object.keys(DEFAULT_CONFIG);

// ── Middleware: require admin role ──────────────────────────────────────────

function requireAdmin(req, res, next) {
  if (process.env.NODE_ENV === 'development') return next();

  const roles = req.user?.roles || [];
  if (!roles.includes('Assessment.Admin')) {
    return res.status(403).json({ error: 'Admin role required' });
  }
  next();
}

router.use(requireAdmin);

// ── Helpers ────────────────────────────────────────────────────────────────

function readDevConfig() {
  try {
    const stored = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    // Deep-merge with defaults so missing fields are filled
    const merged = {};
    for (const section of VALID_SECTIONS) {
      merged[section] = { ...DEFAULT_CONFIG[section], ...(stored[section] || {}) };
    }
    return merged;
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }
}

function writeDevConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + '\n', 'utf8');
}

// ── GET /api/admin/config ──────────────────────────────────────────────────

router.get('/config', async (_req, res) => {
  try {
    const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

    if (isDevMode) {
      return res.json(readDevConfig());
    }

    // Production: read from Cosmos DB
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();

    try {
      const results = await cosmosManager.queryDocuments('SystemConfig', {
        query: 'SELECT * FROM c WHERE c.id = @id',
        parameters: [{ name: '@id', value: 'system-config' }],
      });
      return res.json(results[0]?.config || DEFAULT_CONFIG);
    } catch {
      return res.json(DEFAULT_CONFIG);
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get system configuration', details: err.message });
  }
});

// ── PUT /api/admin/config ──────────────────────────────────────────────────

router.put('/config', validate(schemas.updateSystemConfig), async (req, res) => {
  try {
    const isDevMode = (process.env.NODE_ENV || 'development') === 'development';
    const newConfig = req.body;

    if (!newConfig || typeof newConfig !== 'object') {
      return res.status(400).json({ error: 'Request body must be a valid configuration object' });
    }

    if (isDevMode) {
      const current = readDevConfig();
      const merged = { ...current };
      for (const section of VALID_SECTIONS) {
        if (newConfig[section]) {
          merged[section] = { ...current[section], ...newConfig[section] };
        }
      }
      writeDevConfig(merged);
      return res.json({ message: 'Configuration updated', config: merged });
    }

    // Production: upsert to Cosmos DB
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();

    const current = await cosmosManager.queryDocuments('SystemConfig', {
      query: 'SELECT * FROM c WHERE c.id = @id',
      parameters: [{ name: '@id', value: 'system-config' }],
    }).catch(() => []);

    const merged = { ...(current[0]?.config || DEFAULT_CONFIG) };
    for (const section of VALID_SECTIONS) {
      if (newConfig[section]) {
        merged[section] = { ...(merged[section] || {}), ...newConfig[section] };
      }
    }

    await cosmosManager.upsertDocument('SystemConfig', 'system-config', {
      id: 'system-config',
      config: merged,
      updatedAt: new Date().toISOString(),
    });

    return res.json({ message: 'Configuration updated', config: merged });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update configuration', details: err.message });
  }
});

// ── GET /api/admin/config/:section ─────────────────────────────────────────

router.get('/config/:section', async (req, res) => {
  try {
    const { section } = req.params;
    if (!VALID_SECTIONS.includes(section)) {
      return res.status(400).json({ error: `Invalid section: ${section}. Valid sections: ${VALID_SECTIONS.join(', ')}` });
    }

    const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

    if (isDevMode) {
      const config = readDevConfig();
      return res.json(config[section] || DEFAULT_CONFIG[section]);
    }

    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();

    try {
      const results = await cosmosManager.queryDocuments('SystemConfig', {
        query: 'SELECT * FROM c WHERE c.id = @id',
        parameters: [{ name: '@id', value: 'system-config' }],
      });
      const config = results[0]?.config || DEFAULT_CONFIG;
      return res.json(config[section] || DEFAULT_CONFIG[section]);
    } catch {
      return res.json(DEFAULT_CONFIG[section]);
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get configuration section', details: err.message });
  }
});

// ── PUT /api/admin/config/:section ─────────────────────────────────────────

router.put('/config/:section', validate(schemas.updateSystemConfigSection), async (req, res) => {
  try {
    const { section } = req.params;
    if (!VALID_SECTIONS.includes(section)) {
      return res.status(400).json({ error: `Invalid section: ${section}. Valid sections: ${VALID_SECTIONS.join(', ')}` });
    }

    const isDevMode = (process.env.NODE_ENV || 'development') === 'development';
    const sectionData = req.body;

    if (!sectionData || typeof sectionData !== 'object') {
      return res.status(400).json({ error: 'Request body must be a valid section object' });
    }

    if (isDevMode) {
      const config = readDevConfig();
      config[section] = { ...(config[section] || DEFAULT_CONFIG[section]), ...sectionData };
      writeDevConfig(config);
      return res.json({ message: `Section "${section}" updated`, section: config[section] });
    }

    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();

    const results = await cosmosManager.queryDocuments('SystemConfig', {
      query: 'SELECT * FROM c WHERE c.id = @id',
      parameters: [{ name: '@id', value: 'system-config' }],
    }).catch(() => []);

    // Deep-clone defaults so nested sections are never undefined (#678)
    const config = results[0]?.config
      ? { ...DEFAULT_CONFIG, ...results[0].config }
      : JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    config[section] = { ...(config[section] || DEFAULT_CONFIG[section] || {}), ...sectionData };

    // upsertDocument(collection, id, document) — id is required before document (#678)
    await cosmosManager.upsertDocument('SystemConfig', 'system-config', {
      id: 'system-config',
      config,
      updatedAt: new Date().toISOString(),
    });

    return res.json({ message: `Section "${section}" updated`, section: config[section] });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update configuration section', details: err.message });
  }
});

module.exports = router;
