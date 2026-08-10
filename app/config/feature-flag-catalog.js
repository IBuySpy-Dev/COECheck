/**
 * Shared feature-flag catalog (ADR-005 / #583).
 * Single source for defaults, core vs gated classification, and degrade modes.
 */

/** @typedef {'hide'|'disable'|'readonly'|'fallback'|'hard-block'} DegradeMode */

const DEGRADE_MODES = Object.freeze(['hide', 'disable', 'readonly', 'fallback', 'hard-block']);

/**
 * Core shell capabilities — essential product surfaces.
 * Still require explicit enable when gated via requireFlag; missing catalog
 * entries default closed for gated/commercial IDs.
 */
const CORE_FLAG_IDS = Object.freeze([
  'view-modes',
  'assessment-detail',
  'assessment-editor',
]);

/**
 * Default catalog. Gated/commercial flags default enabled:false (fail closed).
 * Core assessment shell defaults enabled:true for healthy boot when store empty
 * in development only — production middleware never treats missing as enabled.
 */
const DEFAULT_FLAGS = Object.freeze({
  'view-modes': {
    enabled: true,
    status: 'ga',
    label: 'Assessment View Modes',
    degradeMode: 'hide',
    core: true,
  },
  'system-config': {
    enabled: true,
    status: 'ga',
    label: 'System Configuration',
    degradeMode: 'hide',
    core: true,
  },
  'system-setup': {
    enabled: true,
    status: 'ga',
    label: 'System Setup',
    degradeMode: 'hide',
    core: true,
  },
  'assessment-editor': {
    enabled: true,
    status: 'ga',
    label: 'Assessment Editor',
    degradeMode: 'hide',
    core: true,
  },
  'assessment-detail': {
    enabled: true,
    status: 'ga',
    label: 'Assessment Detail View',
    degradeMode: 'hide',
    core: true,
  },
  'type-editor': {
    enabled: false,
    status: 'preview',
    label: 'Assessment Type Editor',
    degradeMode: 'hide',
    core: false,
  },
  'authoring-toolkit': {
    enabled: false,
    status: 'preview',
    label: 'Authoring Toolkit',
    degradeMode: 'hide',
    core: false,
  },
  'user-management': {
    enabled: false,
    status: 'experimental',
    label: 'User Management',
    degradeMode: 'hard-block',
    core: false,
  },
  'activity-log': {
    enabled: false,
    status: 'preview',
    label: 'Activity Log',
    degradeMode: 'hide',
    core: false,
  },
  'excel-import': {
    enabled: false,
    status: 'hidden',
    label: 'Excel/CSV Import',
    degradeMode: 'hide',
    core: false,
  },
  'ai-assistant': {
    enabled: false,
    status: 'hidden',
    label: 'AI Assistant',
    degradeMode: 'hard-block',
    core: false,
  },
});

function normalizeDegradeMode(value) {
  if (typeof value === 'string' && DEGRADE_MODES.includes(value)) {
    return value;
  }
  return 'hide';
}

function isCoreFlag(flagName, flagConfig) {
  if (flagConfig && typeof flagConfig.core === 'boolean') {
    return flagConfig.core;
  }
  return CORE_FLAG_IDS.includes(flagName);
}

/**
 * Evaluate whether a flag allows access (fail-closed).
 * Missing flag → deny. enabled !== true → deny.
 */
function isFlagEnabled(flagConfig) {
  return Boolean(flagConfig && flagConfig.enabled === true);
}

/**
 * Merge stored flags onto catalog defaults without inventing unknown enables.
 * Unknown keys from store are kept but still require enabled === true.
 */
function mergeWithDefaults(storedFlags) {
  const base = {};
  for (const [name, config] of Object.entries(DEFAULT_FLAGS)) {
    base[name] = { ...config };
  }
  if (!storedFlags || typeof storedFlags !== 'object') {
    return base;
  }
  for (const [name, config] of Object.entries(storedFlags)) {
    if (!config || typeof config !== 'object') continue;
    const prior = base[name] || {};
    base[name] = {
      ...prior,
      ...config,
      degradeMode: normalizeDegradeMode(config.degradeMode ?? prior.degradeMode),
      core: typeof config.core === 'boolean' ? config.core : isCoreFlag(name, prior),
    };
  }
  return base;
}

/**
 * Empty/deny-all map used when the flag store fails in production (fail closed).
 */
function denyAllFlags() {
  const denied = {};
  for (const [name, config] of Object.entries(DEFAULT_FLAGS)) {
    denied[name] = {
      ...config,
      enabled: false,
      status: config.status === 'ga' && config.core ? 'ga' : 'hidden',
    };
  }
  return denied;
}

function flagsToPublicArray(flags) {
  return Object.entries(flags).map(([name, config]) => ({
    name,
    enabled: config.enabled === true,
    status: config.status || 'hidden',
    label: config.label || name,
    degradeMode: normalizeDegradeMode(config.degradeMode),
    core: isCoreFlag(name, config),
  }));
}

module.exports = {
  DEGRADE_MODES,
  CORE_FLAG_IDS,
  DEFAULT_FLAGS,
  normalizeDegradeMode,
  isCoreFlag,
  isFlagEnabled,
  mergeWithDefaults,
  denyAllFlags,
  flagsToPublicArray,
};
