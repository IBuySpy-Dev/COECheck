const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const {
  DEFAULT_FLAGS,
  DEGRADE_MODES,
  mergeWithDefaults,
  denyAllFlags,
  flagsToPublicArray,
  normalizeDegradeMode,
} = require('../config/feature-flag-catalog');
const {
  publicCatalogPayload,
  evaluateCapability,
  assertLegacyMapComplete,
  LEGACY_FLAG_TO_CAPABILITY,
} = require('../config/capability-catalog');

const FLAGS_FILE = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'feature-flags.json');

function readDevFlagsRaw() {
  try {
    const data = JSON.parse(fs.readFileSync(FLAGS_FILE, 'utf8'));
    return mergeWithDefaults(data.flags || {});
  } catch {
    return mergeWithDefaults(null);
  }
}

function writeDevFlags(flags) {
  fs.writeFileSync(FLAGS_FILE, JSON.stringify({ flags }, null, 2) + '\n', 'utf8');
}

/**
 * Read flags for API responses.
 * Production store errors → deny-all public surface (fail closed) rather than enabling defaults.
 */
async function readFlags({ failClosedOnError = true } = {}) {
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

  if (isDevMode) {
    return readDevFlagsRaw();
  }

  try {
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();

    const results = await cosmosManager.queryDocuments('SystemConfig', {
      query: 'SELECT * FROM c WHERE c.id = @id',
      parameters: [{ name: '@id', value: 'feature-flags' }],
    });

    if (!results || results.length === 0 || !results[0]?.flags) {
      return mergeWithDefaults(null);
    }
    return mergeWithDefaults(results[0].flags);
  } catch (err) {
    if (failClosedOnError) {
      return denyAllFlags();
    }
    throw err;
  }
}

// ── GET /flags — public, returns evaluated flags ───────────────────────────

router.get('/', async (_req, res) => {
  try {
    const flags = await readFlags({ failClosedOnError: true });
    return res.json(flagsToPublicArray(flags));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get feature flags', details: err.message });
  }
});

// ── GET /flags/catalog — capability catalog + legacy map (#584 / ADR-005) ──

router.get('/catalog', (_req, res) => {
  try {
    const missing = assertLegacyMapComplete();
    if (missing.length > 0) {
      return res.status(500).json({
        error: 'Legacy flag map incomplete',
        missing,
      });
    }
    return res.json(publicCatalogPayload());
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get capability catalog', details: err.message });
  }
});

// ── GET /flags/capabilities/:id — evaluate one capability (packages all-granted) ─

router.get('/capabilities/:id', async (req, res) => {
  try {
    const capabilityId = req.params.id;
    const flags = await readFlags({ failClosedOnError: true });

    // If a legacy flag maps to this capability, fold in release bit
    let releaseAllows = true;
    for (const [flagName, capId] of Object.entries(LEGACY_FLAG_TO_CAPABILITY)) {
      if (capId === capabilityId) {
        releaseAllows = flags[flagName]?.enabled === true;
        break;
      }
    }

    const result = evaluateCapability(capabilityId, { releaseAllows });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to evaluate capability', details: err.message });
  }
});

// ── GET /admin/flags — admin only, returns full flag config ────────────────

router.get('/admin', async (_req, res) => {
  try {
    const flags = await readFlags({ failClosedOnError: true });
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
    let flags = isDevMode ? readDevFlagsRaw() : await readFlags({ failClosedOnError: false });

    if (!flags[flagId]) {
      return res.status(404).json({ error: `Flag "${flagId}" not found` });
    }

    const validStatuses = ['ga', 'preview', 'experimental', 'hidden'];
    if (update.status !== undefined && !validStatuses.includes(update.status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    if (update.degradeMode !== undefined && !DEGRADE_MODES.includes(update.degradeMode)) {
      return res.status(400).json({
        error: `Invalid degradeMode. Must be one of: ${DEGRADE_MODES.join(', ')}`,
      });
    }

    if (update.enabled !== undefined) flags[flagId].enabled = Boolean(update.enabled);
    if (update.status !== undefined) flags[flagId].status = update.status;
    if (update.label !== undefined) flags[flagId].label = String(update.label);
    if (update.degradeMode !== undefined) {
      flags[flagId].degradeMode = normalizeDegradeMode(update.degradeMode);
    }
    flags[flagId].updatedAt = new Date().toISOString();

    if (isDevMode) {
      writeDevFlags(flags);
      return res.json({ message: `Flag "${flagId}" updated`, flag: { name: flagId, ...flags[flagId] } });
    }

    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();

    await cosmosManager.upsertDocument('SystemConfig', 'feature-flags', {
      id: 'feature-flags',
      flags,
      updatedAt: new Date().toISOString(),
    });

    return res.json({ message: `Flag "${flagId}" updated`, flag: { name: flagId, ...flags[flagId] } });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update feature flag', details: err.message });
  }
});

router._readFlags = readFlags;
router.DEFAULT_FLAGS = DEFAULT_FLAGS;

module.exports = router;
