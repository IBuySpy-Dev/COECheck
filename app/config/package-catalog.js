/**
 * Commercial package definitions (ADR-005 / #585).
 * Packages grant capabilities + limit profile placeholders.
 * Entra RBAC remains separate from package SKU.
 */

const { CAPABILITIES, listCapabilities } = require('./capability-catalog');

const ALL_CAPABILITY_IDS = Object.freeze(Object.keys(CAPABILITIES));

const CORE_CAPABILITY_IDS = Object.freeze(
  listCapabilities()
    .filter((c) => c.core)
    .map((c) => c.id)
);

/**
 * @typedef {{
 *   id: string,
 *   label: string,
 *   description: string,
 *   capabilityIds: string[],
 *   limits: Record<string, { soft?: number, hard?: number, unit: string }>,
 * }} PackageDefinition
 */

/** @type {Readonly<Record<string, PackageDefinition>>} */
const PACKAGES = Object.freeze({
  basic: {
    id: 'basic',
    label: 'Basic',
    description: 'Core assessment shell for non-commercial / starter tenants',
    capabilityIds: [...CORE_CAPABILITY_IDS],
    limits: {
      'meter.assessments.month': { soft: 25, hard: 50, unit: 'count' },
      'meter.ai.calls.day': { soft: 0, hard: 0, unit: 'count' },
      'meter.seats': { soft: 5, hard: 10, unit: 'count' },
    },
  },
  premium: {
    id: 'premium',
    label: 'Premium',
    description: 'Authoring and imports on top of core shell',
    capabilityIds: [
      ...CORE_CAPABILITY_IDS,
      'authoring.type-editor',
      'authoring.toolkit',
      'imports.excel',
      'admin.activity-log',
    ],
    limits: {
      'meter.assessments.month': { soft: 200, hard: 500, unit: 'count' },
      'meter.ai.calls.day': { soft: 50, hard: 100, unit: 'count' },
      'meter.seats': { soft: 25, hard: 50, unit: 'count' },
    },
  },
  enterprise: {
    id: 'enterprise',
    label: 'Enterprise',
    description: 'Full product surface including AI and admin',
    capabilityIds: [...ALL_CAPABILITY_IDS],
    limits: {
      'meter.assessments.month': { soft: 2000, hard: 10000, unit: 'count' },
      'meter.ai.calls.day': { soft: 500, hard: 2000, unit: 'count' },
      'meter.seats': { soft: 250, hard: 1000, unit: 'count' },
    },
  },
});

const DEFAULT_PACKAGE_ID = 'enterprise';

function listPackages() {
  return Object.values(PACKAGES).map((p) => ({
    ...p,
    capabilityIds: [...p.capabilityIds],
    limits: { ...p.limits },
  }));
}

function getPackage(packageId) {
  if (!packageId) return undefined;
  return PACKAGES[String(packageId).toLowerCase()];
}

/**
 * Resolve active package id for a tenant.
 * Precedence: explicit binding → TENANT_PACKAGE env → DEFAULT_PACKAGE_ID.
 * @param {{ packageId?: string, tenantId?: string } | null} binding
 */
function resolvePackageId(binding) {
  if (binding?.packageId && PACKAGES[String(binding.packageId).toLowerCase()]) {
    return String(binding.packageId).toLowerCase();
  }
  const envPkg = (process.env.TENANT_PACKAGE || '').toLowerCase();
  if (envPkg && PACKAGES[envPkg]) return envPkg;
  return DEFAULT_PACKAGE_ID;
}

/**
 * Whether package grants the capability.
 * Unknown package → deny commercial; core capabilities still need an explicit package.
 */
function packageGrantsCapability(packageId, capabilityId) {
  const pkg = getPackage(packageId);
  if (!pkg) return false;
  return pkg.capabilityIds.includes(capabilityId);
}

function getLimitProfile(packageId) {
  const pkg = getPackage(packageId);
  return pkg ? { ...pkg.limits } : {};
}

module.exports = {
  PACKAGES,
  DEFAULT_PACKAGE_ID,
  CORE_CAPABILITY_IDS,
  ALL_CAPABILITY_IDS,
  listPackages,
  getPackage,
  resolvePackageId,
  packageGrantsCapability,
  getLimitProfile,
};
