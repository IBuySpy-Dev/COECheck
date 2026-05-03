const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const FLAGS_FILE = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'feature-flags.json');

const DEFAULT_FLAGS = {
  'view-modes': { enabled: true, status: 'ga', label: 'Assessment View Modes' },
  'system-config': { enabled: true, status: 'ga', label: 'System Configuration' },
  'system-setup': { enabled: true, status: 'ga', label: 'System Setup' },
  'assessment-editor': { enabled: true, status: 'ga', label: 'Assessment Editor' },
  'assessment-detail': { enabled: true, status: 'ga', label: 'Assessment Detail View' },
  'type-editor': { enabled: true, status: 'preview', label: 'Assessment Type Editor' },
  'authoring-toolkit': { enabled: true, status: 'preview', label: 'Authoring Toolkit' },
  'user-management': { enabled: true, status: 'experimental', label: 'User Management' },
  'activity-log': { enabled: true, status: 'preview', label: 'Activity Log' },
  'excel-import': { enabled: false, status: 'hidden', label: 'Excel/CSV Import' },
  'ai-assistant': { enabled: false, status: 'hidden', label: 'AI Assistant' },
};

// ── Helpers ────────────────────────────────────────────────────────────────

function readDevFlags() {
  try {
    const data = JSON.parse(fs.readFileSync(FLAGS_FILE, 'utf8'));
    return data.flags || DEFAULT_FLAGS;
  } catch {
    return { ...DEFAULT_FLAGS };
  }
}

function writeDevFlags(flags) {
  fs.writeFileSync(FLAGS_FILE, JSON.stringify({ flags }, null, 2) + '\n', 'utf8');
}

async function readFlags() {
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

  if (isDevMode) {
    return readDevFlags();
  }

  // Production: read from Cosmos DB
  const CosmosConnectionManager = require('../config/cosmos-connection-manager');
  const cosmosManager = new CosmosConnectionManager();
  await cosmosManager.getClient();

  try {
    const results = await cosmosManager.queryDocuments('SystemConfig', {
      query: 'SELECT * FROM c WHERE c.id = @id',
      parameters: [{ name: '@id', value: 'feature-flags' }],
    });
    return results[0]?.flags || DEFAULT_FLAGS;
  } catch {
    return { ...DEFAULT_FLAGS };
  }
}

function flagsToArray(flags) {
  return Object.entries(flags).map(([name, config]) => ({
    name,
    enabled: config.enabled,
    status: config.status,
    label: config.label,
  }));
}

// ── GET /flags — public, returns evaluated flags ───────────────────────────

router.get('/', async (_req, res) => {
  try {
    const flags = await readFlags();
    return res.json(flagsToArray(flags));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get feature flags', details: err.message });
  }
});

// ── GET /admin/flags — admin only, returns full flag config ────────────────

router.get('/admin', async (_req, res) => {
  try {
    const flags = await readFlags();
    return res.json({ flags });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get feature flags', details: err.message });
  }
});

// ── PUT /admin/flags/:flagId — admin only, update a flag ───────────────────

router.put('/admin/:flagId', async (req, res) => {
  try {
    const { flagId } = req.params;
    const update = req.body;

    if (!update || typeof update !== 'object') {
      return res.status(400).json({ error: 'Request body must be a valid flag object' });
    }

    const isDevMode = (process.env.NODE_ENV || 'development') === 'development';
    let flags;

    if (isDevMode) {
      flags = readDevFlags();
    } else {
      flags = await readFlags();
    }

    if (!flags[flagId]) {
      return res.status(404).json({ error: `Flag "${flagId}" not found` });
    }

    // Merge update into existing flag
    const validStatuses = ['ga', 'preview', 'experimental', 'hidden'];
    if (update.status !== undefined && !validStatuses.includes(update.status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    if (update.enabled !== undefined) flags[flagId].enabled = Boolean(update.enabled);
    if (update.status !== undefined) flags[flagId].status = update.status;
    if (update.label !== undefined) flags[flagId].label = String(update.label);
    flags[flagId].updatedAt = new Date().toISOString();

    if (isDevMode) {
      writeDevFlags(flags);
      return res.json({ message: `Flag "${flagId}" updated`, flag: { name: flagId, ...flags[flagId] } });
    }

    // Production: upsert to Cosmos DB
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();

    await cosmosManager.upsertDocument('SystemConfig', {
      id: 'feature-flags',
      flags,
      updatedAt: new Date().toISOString(),
    });

    return res.json({ message: `Flag "${flagId}" updated`, flag: { name: flagId, ...flags[flagId] } });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update feature flag', details: err.message });
  }
});

// Export readFlags for use by requireFlag middleware
router._readFlags = readFlags;

module.exports = router;
