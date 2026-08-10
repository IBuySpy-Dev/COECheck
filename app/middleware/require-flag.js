const path = require('path');
const fs = require('fs');
const {
  DEFAULT_FLAGS,
  isFlagEnabled,
  mergeWithDefaults,
  denyAllFlags,
  normalizeDegradeMode,
} = require('../config/feature-flag-catalog');

const FLAGS_FILE = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'feature-flags.json');

function readDevFlags() {
  try {
    const data = JSON.parse(fs.readFileSync(FLAGS_FILE, 'utf8'));
    return mergeWithDefaults(data.flags || {});
  } catch {
    return mergeWithDefaults(null);
  }
}

async function loadFlagsForGate() {
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

  if (isDevMode) {
    return { flags: readDevFlags(), source: 'dev-file' };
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
      return { flags: mergeWithDefaults(null), source: 'catalog-default' };
    }

    return { flags: mergeWithDefaults(results[0].flags), source: 'cosmos' };
  } catch (err) {
    return {
      flags: denyAllFlags(),
      source: 'deny-all-on-error',
      error: err && err.message ? err.message : 'flag-store-error',
    };
  }
}

function deny(res, flagName, reason, degradeMode) {
  return res.status(404).json({
    error: 'Not found',
    code: 'FEATURE_FLAG_DENIED',
    flag: flagName,
    reason,
    degradeMode: normalizeDegradeMode(degradeMode),
  });
}

/**
 * Middleware factory: deny (404) unless the named flag is explicitly enabled.
 * Fail-closed on missing flags, disabled flags, and store errors (#583 / ADR-005).
 * @param {string} flagName
 */
function requireFlag(flagName) {
  return async function requireFlagMiddleware(req, res, next) {
    try {
      const { flags, source } = await loadFlagsForGate();
      const flag = flags[flagName];

      req.featureFlag = {
        name: flagName,
        enabled: isFlagEnabled(flag),
        status: flag?.status || 'hidden',
        degradeMode: normalizeDegradeMode(flag?.degradeMode),
        source,
      };

      if (source === 'deny-all-on-error') {
        return deny(res, flagName, 'flag_store_error', flag?.degradeMode || 'hard-block');
      }

      if (!flag) {
        return deny(res, flagName, 'flag_missing', 'hard-block');
      }

      if (!isFlagEnabled(flag)) {
        return deny(res, flagName, 'flag_disabled', flag.degradeMode);
      }

      return next();
    } catch {
      return deny(res, flagName, 'flag_evaluation_error', 'hard-block');
    }
  };
}

module.exports = requireFlag;
module.exports.loadFlagsForGate = loadFlagsForGate;
module.exports.DEFAULT_FLAGS = DEFAULT_FLAGS;
