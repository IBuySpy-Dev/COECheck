/**
 * Tenant package binding + effective entitlements (#585 / ADR-005).
 * Phase 1: SystemConfig document or dev JSON; packages all defined in code.
 */

const path = require('path');
const fs = require('fs');
const {
  listPackages,
  getPackage,
  resolvePackageId,
  packageGrantsCapability,
  getLimitProfile,
  DEFAULT_PACKAGE_ID,
} = require('../config/package-catalog');
const {
  CAPABILITIES,
  listCapabilities,
  evaluateCapability,
  LEGACY_FLAG_TO_CAPABILITY,
} = require('../config/capability-catalog');
const {
  isFlagEnabled,
  mergeWithDefaults,
  denyAllFlags,
} = require('../config/feature-flag-catalog');

const BINDING_FILE = path.join(
  __dirname,
  '..',
  'config',
  'dev-fallback',
  'coecheck',
  'data',
  'tenant-entitlement.json'
);

function readDevBinding() {
  try {
    const raw = JSON.parse(fs.readFileSync(BINDING_FILE, 'utf8'));
    return {
      tenantId: raw.tenantId || 'dev-tenant',
      packageId: raw.packageId || DEFAULT_PACKAGE_ID,
      updatedAt: raw.updatedAt || null,
    };
  } catch {
    return {
      tenantId: 'dev-tenant',
      packageId: DEFAULT_PACKAGE_ID,
      updatedAt: null,
    };
  }
}

function writeDevBinding(binding) {
  const dir = path.dirname(BINDING_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    BINDING_FILE,
    JSON.stringify(
      {
        tenantId: binding.tenantId,
        packageId: binding.packageId,
        updatedAt: new Date().toISOString(),
      },
      null,
      2
    ) + '\n',
    'utf8'
  );
}

/**
 * Load tenant → package binding (fail closed to default package on error is OK
 * for non-commercial; commercial enforcement is package ∩ flags).
 */
async function loadTenantBinding(tenantId = 'default') {
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';
  if (isDevMode) {
    const b = readDevBinding();
    return { ...b, tenantId: tenantId || b.tenantId, source: 'dev-file' };
  }

  try {
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();
    const id = `tenant-entitlement:${tenantId || 'default'}`;
    const results = await cosmosManager.queryDocuments('SystemConfig', {
      query: 'SELECT * FROM c WHERE c.id = @id',
      parameters: [{ name: '@id', value: id }],
    });
    if (!results || results.length === 0) {
      return {
        tenantId: tenantId || 'default',
        packageId: resolvePackageId(null),
        updatedAt: null,
        source: 'default-package',
      };
    }
    const doc = results[0];
    return {
      tenantId: doc.tenantId || tenantId || 'default',
      packageId: resolvePackageId(doc),
      updatedAt: doc.updatedAt || null,
      source: 'cosmos',
    };
  } catch (err) {
    return {
      tenantId: tenantId || 'default',
      packageId: resolvePackageId(null),
      updatedAt: null,
      source: 'default-on-error',
      error: err && err.message ? err.message : 'binding-load-error',
    };
  }
}

async function saveTenantBinding(tenantId, packageId) {
  const pkg = getPackage(packageId);
  if (!pkg) {
    const err = new Error(`Unknown package "${packageId}"`);
    err.code = 'UNKNOWN_PACKAGE';
    throw err;
  }

  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';
  const payload = {
    tenantId: tenantId || 'default',
    packageId: pkg.id,
    updatedAt: new Date().toISOString(),
  };

  if (isDevMode) {
    writeDevBinding(payload);
    return { ...payload, source: 'dev-file' };
  }

  const CosmosConnectionManager = require('../config/cosmos-connection-manager');
  const cosmosManager = new CosmosConnectionManager();
  await cosmosManager.getClient();
  const id = `tenant-entitlement:${payload.tenantId}`;
  await cosmosManager.upsertDocument('SystemConfig', id, {
    id,
    type: 'tenant-entitlement',
    ...payload,
  });
  return { ...payload, source: 'cosmos' };
}

async function loadReleaseFlags() {
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';
  if (isDevMode) {
    try {
      const flagsPath = path.join(
        __dirname,
        '..',
        'config',
        'dev-fallback',
        'coecheck',
        'data',
        'feature-flags.json'
      );
      const data = JSON.parse(fs.readFileSync(flagsPath, 'utf8'));
      return mergeWithDefaults(data.flags || {});
    } catch {
      return mergeWithDefaults(null);
    }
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
  } catch {
    return denyAllFlags();
  }
}

function releaseAllowsCapability(flags, capabilityId) {
  // Find legacy flags mapped to this capability
  const mapped = Object.entries(LEGACY_FLAG_TO_CAPABILITY).filter(
    ([, capId]) => capId === capabilityId
  );
  if (mapped.length === 0) {
    // No release flag → allow package decision only
    return true;
  }
  // Any mapped flag enabled is enough (single flag per cap today)
  return mapped.some(([flagName]) => isFlagEnabled(flags[flagName]));
}

/**
 * Build entitlements snapshot for caller.
 * @param {{ tenantId?: string, principalId?: string, role?: string }} ctx
 */
async function getEntitlementsForCaller(ctx = {}) {
  const tenantId = ctx.tenantId || 'default';
  const binding = await loadTenantBinding(tenantId);
  const packageId = resolvePackageId(binding);
  const pkg = getPackage(packageId);
  const flags = await loadReleaseFlags();

  const capabilities = listCapabilities().map((cap) => {
    const grantedByPackage = packageGrantsCapability(packageId, cap.id);
    const releaseOk = releaseAllowsCapability(flags, cap.id);
    const result = evaluateCapability(cap.id, {
      packageGrantsAll: grantedByPackage,
      releaseAllows: releaseOk,
      targetingAllows: true,
      quotaAllows: true,
    });
    return {
      id: cap.id,
      label: cap.label,
      core: cap.core,
      commercial: cap.commercial,
      degradeMode: cap.degradeMode,
      allowed: result.allowed === true,
      reason: result.reason,
    };
  });

  return {
    tenantId: binding.tenantId,
    principalId: ctx.principalId || null,
    role: ctx.role || null,
    package: pkg
      ? {
          id: pkg.id,
          label: pkg.label,
          description: pkg.description,
        }
      : null,
    limits: getLimitProfile(packageId),
    capabilities,
    bindingSource: binding.source,
    evaluatedAt: new Date().toISOString(),
    note: 'Entra RBAC (admin/contributor/reader) is independent of package SKU',
  };
}

/**
 * Check a single capability for middleware dual-read.
 */
async function isCapabilityAllowed(capabilityId, ctx = {}) {
  const snap = await getEntitlementsForCaller(ctx);
  const row = snap.capabilities.find((c) => c.id === capabilityId);
  return {
    allowed: row?.allowed === true,
    reason: row?.reason || 'capability_unknown',
    packageId: snap.package?.id,
    degradeMode: CAPABILITIES[capabilityId]?.degradeMode || 'hard-block',
  };
}

module.exports = {
  loadTenantBinding,
  saveTenantBinding,
  getEntitlementsForCaller,
  isCapabilityAllowed,
  listPackages,
  BINDING_FILE,
};
