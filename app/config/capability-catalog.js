/**
 * Capability catalog + groups + legacy flag map (ADR-005 / #584).
 * Capabilities are the stable product vocabulary; feature flags remain
 * release/kill-switch knobs mapped via LEGACY_FLAG_TO_CAPABILITY.
 */

const { DEFAULT_FLAGS, DEGRADE_MODES, normalizeDegradeMode } = require('./feature-flag-catalog');

/** @typedef {'hide'|'disable'|'readonly'|'fallback'|'hard-block'} DegradeMode */

/**
 * Stable capability IDs (dot-namespaced).
 * @type {Readonly<Record<string, {
 *   id: string,
 *   label: string,
 *   description: string,
 *   core: boolean,
 *   commercial: boolean,
 *   degradeMode: DegradeMode,
 *   owner: string,
 * }>>}
 */
const CAPABILITIES = Object.freeze({
  'shell.view-modes': {
    id: 'shell.view-modes',
    label: 'Assessment view modes',
    description: 'Switch assessment presentation modes',
    core: true,
    commercial: false,
    degradeMode: 'hide',
    owner: 'product',
  },
  'shell.system-config': {
    id: 'shell.system-config',
    label: 'System configuration',
    description: 'Read/update system configuration UI',
    core: true,
    commercial: false,
    degradeMode: 'hide',
    owner: 'platform',
  },
  'shell.system-setup': {
    id: 'shell.system-setup',
    label: 'System setup',
    description: 'Initial setup wizard surfaces',
    core: true,
    commercial: false,
    degradeMode: 'hide',
    owner: 'platform',
  },
  'assessments.edit': {
    id: 'assessments.edit',
    label: 'Assessment editor',
    description: 'Create and edit assessments',
    core: true,
    commercial: false,
    degradeMode: 'hide',
    owner: 'product',
  },
  'assessments.detail': {
    id: 'assessments.detail',
    label: 'Assessment detail',
    description: 'View assessment detail and scores',
    core: true,
    commercial: false,
    degradeMode: 'hide',
    owner: 'product',
  },
  'authoring.type-editor': {
    id: 'authoring.type-editor',
    label: 'Assessment type editor',
    description: 'Edit assessment type definitions',
    core: false,
    commercial: true,
    degradeMode: 'hide',
    owner: 'product',
  },
  'authoring.toolkit': {
    id: 'authoring.toolkit',
    label: 'Authoring toolkit',
    description: 'Advanced authoring tools',
    core: false,
    commercial: true,
    degradeMode: 'hide',
    owner: 'product',
  },
  'admin.user-management': {
    id: 'admin.user-management',
    label: 'User management',
    description: 'Manage users and roles',
    core: false,
    commercial: true,
    degradeMode: 'hard-block',
    owner: 'platform',
  },
  'admin.activity-log': {
    id: 'admin.activity-log',
    label: 'Activity log',
    description: 'View platform activity log',
    core: false,
    commercial: true,
    degradeMode: 'hide',
    owner: 'platform',
  },
  'imports.excel': {
    id: 'imports.excel',
    label: 'Excel/CSV import',
    description: 'Bulk import assessments from spreadsheets',
    core: false,
    commercial: true,
    degradeMode: 'hide',
    owner: 'product',
  },
  'ai.assistant': {
    id: 'ai.assistant',
    label: 'AI assistant',
    description: 'AI-assisted coaching and generation',
    core: false,
    commercial: true,
    degradeMode: 'hard-block',
    owner: 'ai',
  },
});

/**
 * Groups are composition labels only (not a second authz engine).
 */
const GROUPS = Object.freeze({
  'group.core-shell': {
    id: 'group.core-shell',
    label: 'Core shell',
    description: 'Essential product chrome and assessment basics',
    capabilityIds: [
      'shell.view-modes',
      'shell.system-config',
      'shell.system-setup',
      'assessments.edit',
      'assessments.detail',
    ],
  },
  'group.authoring': {
    id: 'group.authoring',
    label: 'Authoring',
    description: 'Type and content authoring surfaces',
    capabilityIds: ['authoring.type-editor', 'authoring.toolkit'],
  },
  'group.admin': {
    id: 'group.admin',
    label: 'Administration',
    description: 'Tenant/admin operations',
    capabilityIds: ['admin.user-management', 'admin.activity-log'],
  },
  'group.imports': {
    id: 'group.imports',
    label: 'Imports',
    description: 'Bulk data import',
    capabilityIds: ['imports.excel'],
  },
  'group.ai': {
    id: 'group.ai',
    label: 'AI',
    description: 'AI-assisted features',
    capabilityIds: ['ai.assistant'],
  },
});

/**
 * Complete map of current legacy feature-flag keys → capability IDs.
 */
const LEGACY_FLAG_TO_CAPABILITY = Object.freeze({
  'view-modes': 'shell.view-modes',
  'system-config': 'shell.system-config',
  'system-setup': 'shell.system-setup',
  'assessment-editor': 'assessments.edit',
  'assessment-detail': 'assessments.detail',
  'type-editor': 'authoring.type-editor',
  'authoring-toolkit': 'authoring.toolkit',
  'user-management': 'admin.user-management',
  'activity-log': 'admin.activity-log',
  'excel-import': 'imports.excel',
  'ai-assistant': 'ai.assistant',
});

function capabilityFromLegacyFlag(flagName) {
  const id = LEGACY_FLAG_TO_CAPABILITY[flagName];
  return id ? CAPABILITIES[id] : undefined;
}

function listCapabilities() {
  return Object.values(CAPABILITIES).map((c) => ({ ...c }));
}

function listGroups() {
  return Object.values(GROUPS).map((g) => ({
    ...g,
    capabilityIds: [...g.capabilityIds],
  }));
}

/**
 * Phase-1 evaluator (ADR-005 §effective).
 * Packages still "all granted" for non-commercial tenants until #585.
 * Release flag layer still comes from legacy flag enabled bit when provided.
 *
 * @param {string} capabilityId
 * @param {{
 *   releaseAllows?: boolean,
 *   packageGrantsAll?: boolean,
 *   targetingAllows?: boolean,
 *   quotaAllows?: boolean,
 * }} [context]
 */
function evaluateCapability(capabilityId, context = {}) {
  const cap = CAPABILITIES[capabilityId];
  if (!cap) {
    return {
      capabilityId,
      allowed: false,
      reason: 'capability_unknown',
      degradeMode: 'hard-block',
    };
  }

  const packageGrantsAll = context.packageGrantsAll !== false; // default all granted (#585 later)
  const releaseAllows = context.releaseAllows !== false;
  const targetingAllows = context.targetingAllows !== false;
  const quotaAllows = context.quotaAllows !== false;

  if (!packageGrantsAll) {
    return {
      capabilityId,
      allowed: false,
      reason: 'package_denied',
      degradeMode: cap.degradeMode,
      core: cap.core,
    };
  }
  if (!releaseAllows) {
    return {
      capabilityId,
      allowed: false,
      reason: 'release_flag_off',
      degradeMode: cap.degradeMode,
      core: cap.core,
    };
  }
  if (!targetingAllows) {
    return {
      capabilityId,
      allowed: false,
      reason: 'targeting_denied',
      degradeMode: cap.degradeMode,
      core: cap.core,
    };
  }
  if (!quotaAllows) {
    return {
      capabilityId,
      allowed: false,
      reason: 'quota_exceeded',
      degradeMode: cap.degradeMode,
      core: cap.core,
    };
  }

  return {
    capabilityId,
    allowed: true,
    reason: 'granted',
    degradeMode: cap.degradeMode,
    core: cap.core,
  };
}

/**
 * Dual-read: resolve legacy flag name through capability + release enabled bit.
 * @param {string} flagName
 * @param {boolean} flagEnabled
 */
function evaluateLegacyFlag(flagName, flagEnabled) {
  const cap = capabilityFromLegacyFlag(flagName);
  if (!cap) {
    // Unknown legacy flags remain fail-closed at the flag layer
    return {
      flagName,
      capabilityId: null,
      allowed: false,
      reason: 'legacy_flag_unmapped',
      degradeMode: 'hard-block',
    };
  }
  const result = evaluateCapability(cap.id, { releaseAllows: flagEnabled === true });
  return { flagName, ...result };
}

/**
 * Assert catalog covers every DEFAULT_FLAGS key (kept in sync).
 */
function assertLegacyMapComplete() {
  const missing = [];
  for (const flagName of Object.keys(DEFAULT_FLAGS)) {
    if (!LEGACY_FLAG_TO_CAPABILITY[flagName]) {
      missing.push(flagName);
    }
  }
  return missing;
}

function publicCatalogPayload() {
  return {
    capabilities: listCapabilities(),
    groups: listGroups(),
    legacyFlagMap: { ...LEGACY_FLAG_TO_CAPABILITY },
    degradeModes: [...DEGRADE_MODES],
  };
}

module.exports = {
  CAPABILITIES,
  GROUPS,
  LEGACY_FLAG_TO_CAPABILITY,
  capabilityFromLegacyFlag,
  listCapabilities,
  listGroups,
  evaluateCapability,
  evaluateLegacyFlag,
  assertLegacyMapComplete,
  publicCatalogPayload,
  normalizeDegradeMode,
};
