const path = require('path');
const fs = require('fs');
const {
  DEFAULT_FLAGS,
  isFlagEnabled,
  mergeWithDefaults,
  denyAllFlags,
  normalizeDegradeMode,
} = require('../config/feature-flag-catalog');
const { evaluateLegacyFlag, capabilityFromLegacyFlag } = require('../config/capability-catalog');
const {
  packageGrantsCapability,
  resolvePackageId,
} = require('../config/package-catalog');
const { loadTenantBinding } = require('../services/entitlements-service');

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
      const flagOn = isFlagEnabled(flag);

      const tenantId =
        req.headers?.['x-tenant-id'] ||
        req.user?.tenantId ||
        process.env.DEFAULT_TENANT_ID ||
        'default';
      const binding = await loadTenantBinding(tenantId);
      const packageId = resolvePackageId(binding);
      const capMeta = capabilityFromLegacyFlag(flagName);
      const grantedByPackage = capMeta
        ? packageGrantsCapability(packageId, capMeta.id)
        : false;

      // Dual-read: release flag ∧ package grant (#585)
      const capability = evaluateLegacyFlag(flagName, flagOn);
      if (capability.allowed && !grantedByPackage) {
        capability.allowed = false;
        capability.reason = 'package_denied';
      }

      req.featureFlag = {
        name: flagName,
        enabled: flagOn,
        status: flag?.status || 'hidden',
        degradeMode: normalizeDegradeMode(flag?.degradeMode || capability.degradeMode),
        source,
        capabilityId: capability.capabilityId || capMeta?.id || null,
        capabilityAllowed: capability.allowed === true,
        capabilityReason: capability.reason,
        packageId,
      };

      if (source === 'deny-all-on-error') {
        return deny(res, flagName, 'flag_store_error', flag?.degradeMode || 'hard-block');
      }

      if (!flag) {
        return deny(res, flagName, 'flag_missing', 'hard-block');
      }

      if (!flagOn) {
        return deny(res, flagName, 'flag_disabled', flag.degradeMode);
      }

      if (capability.allowed !== true) {
        return deny(
          res,
          flagName,
          capability.reason || 'capability_denied',
          capability.degradeMode || flag.degradeMode
        );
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
