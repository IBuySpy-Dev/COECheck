/**
 * Usage events + package limit enforcement (#586 / ADR-005 P3).
 * Append-friendly store; soft/hard limits from package-catalog.
 * Billing providers stay out of this module.
 */

const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { getLimitProfile, resolvePackageId } = require('../config/package-catalog');
const { loadTenantBinding } = require('./entitlements-service');
const { logger } = require('../utility/logger');

const USAGE_EVENTS_CONTAINER = 'UsageEvents';
const EVENTS_FILE = path.join(
  __dirname,
  '..',
  'config',
  'dev-fallback',
  'coecheck',
  'data',
  'usage-events.json'
);

/** Meter window helpers */
const METER_WINDOWS = Object.freeze({
  'meter.assessments.month': 'month',
  'meter.ai.calls.day': 'day',
  'meter.seats': 'none',
});

function isDevMode() {
  return (process.env.NODE_ENV || 'development') === 'development';
}

function windowStart(windowKey, now = new Date()) {
  const d = new Date(now);
  if (windowKey === 'day') {
    d.setUTCHours(0, 0, 0, 0);
    return d.toISOString();
  }
  if (windowKey === 'month') {
    d.setUTCDate(1);
    d.setUTCHours(0, 0, 0, 0);
    return d.toISOString();
  }
  return null;
}

function readDevEvents() {
  try {
    const raw = JSON.parse(fs.readFileSync(EVENTS_FILE, 'utf8'));
    return Array.isArray(raw.events) ? raw.events : [];
  } catch {
    return [];
  }
}

function writeDevEvents(events) {
  const dir = path.dirname(EVENTS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  // Retention: keep last 5000 events in dev file
  const trimmed = events.slice(-5000);
  fs.writeFileSync(
    EVENTS_FILE,
    JSON.stringify({ events: trimmed, updatedAt: new Date().toISOString() }, null, 2) + '\n',
    'utf8'
  );
}

/**
 * @param {{
 *   tenantId: string,
 *   principalId?: string|null,
 *   meterId: string,
 *   capabilityId?: string|null,
 *   quantity?: number,
 *   correlationId?: string|null,
 *   metadata?: object,
 * }} evt
 */
async function recordUsageEvent(evt) {
  const quantity = Number(evt.quantity);
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  const doc = {
    id: uuidv4(),
    type: 'usage-event',
    tenantId: evt.tenantId || 'default',
    principalId: evt.principalId || null,
    meterId: evt.meterId,
    capabilityId: evt.capabilityId || null,
    quantity: safeQty,
    correlationId: evt.correlationId || null,
    timestamp: new Date().toISOString(),
    metadata: evt.metadata && typeof evt.metadata === 'object' ? evt.metadata : {},
  };

  if (isDevMode()) {
    const events = readDevEvents();
    events.push(doc);
    writeDevEvents(events);
    return { ...doc, source: 'dev-file' };
  }

  try {
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();
    await cosmosManager.upsertDocument(USAGE_EVENTS_CONTAINER, doc.id, doc);
    return { ...doc, source: 'cosmos' };
  } catch (err) {
    logger.error('Failed to persist usage event', {
      meterId: doc.meterId,
      tenantId: doc.tenantId,
      correlationId: doc.correlationId,
      error: err && err.message ? err.message : 'unknown',
    });
    const e = new Error('usage_event_persist_failed');
    e.code = 'USAGE_PERSIST_FAILED';
    e.cause = err;
    throw e;
  }
}

/**
 * Sum quantities for tenant+meter since window start.
 */
async function sumUsage(tenantId, meterId, now = new Date()) {
  const windowKey = METER_WINDOWS[meterId] || 'month';
  const start = windowStart(windowKey, now);
  const tid = tenantId || 'default';

  if (isDevMode()) {
    const events = readDevEvents().filter((e) => {
      if (e.tenantId !== tid || e.meterId !== meterId) return false;
      if (!start) return true;
      return e.timestamp >= start;
    });
    return events.reduce((acc, e) => acc + (Number(e.quantity) || 0), 0);
  }

  try {
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();
    const parameters = [
      { name: '@tenantId', value: tid },
      { name: '@meterId', value: meterId },
    ];
    let query =
      'SELECT VALUE SUM(c.quantity) FROM c WHERE c.tenantId = @tenantId AND c.meterId = @meterId AND c.type = "usage-event"';
    if (start) {
      query += ' AND c.timestamp >= @start';
      parameters.push({ name: '@start', value: start });
    }
    const results = await cosmosManager.queryDocuments(USAGE_EVENTS_CONTAINER, {
      query,
      parameters,
    });
    const total = Array.isArray(results) ? results[0] : results;
    return Number(total) || 0;
  } catch (err) {
    logger.warn('sumUsage failed closed', {
      tenantId: tid,
      meterId,
      error: err && err.message ? err.message : 'unknown',
    });
    // Fail closed for commercial meters: treat as exhausted on read error
    return Number.MAX_SAFE_INTEGER;
  }
}

/**
 * Evaluate soft/hard limits for a meter before consuming `quantity`.
 * hard=0 means hard-block (no allowance).
 * Missing limit profile → allow (meter not configured for package).
 */
async function checkQuota(tenantId, meterId, quantity = 1, packageIdOverride = null) {
  const binding = packageIdOverride
    ? { packageId: packageIdOverride }
    : await loadTenantBinding(tenantId || 'default');
  const packageId = resolvePackageId(binding);
  const limits = getLimitProfile(packageId);
  const profile = limits[meterId];

  if (!profile) {
    return {
      allowed: true,
      softExceeded: false,
      hardExceeded: false,
      used: 0,
      projected: 0,
      soft: null,
      hard: null,
      packageId,
      meterId,
      reason: 'no_limit_profile',
    };
  }

  const hard = profile.hard;
  const soft = profile.soft;
  const used = await sumUsage(tenantId || 'default', meterId);
  const qty = Number.isFinite(Number(quantity)) && Number(quantity) > 0 ? Number(quantity) : 1;
  const projected = used + qty;

  // hard === 0 → no allowance
  const hardExceeded =
    hard === 0 || (typeof hard === 'number' && hard >= 0 && projected > hard);
  const softExceeded =
    typeof soft === 'number' && soft >= 0 && projected > soft && !hardExceeded;

  return {
    allowed: !hardExceeded,
    softExceeded: !!softExceeded,
    hardExceeded: !!hardExceeded,
    used,
    projected,
    soft: soft ?? null,
    hard: hard ?? null,
    packageId,
    meterId,
    reason: hardExceeded ? 'quota_hard_exceeded' : softExceeded ? 'quota_soft_exceeded' : 'ok',
  };
}

/**
 * Check then record. Throws / returns denial for hard limits.
 * Soft exceed: allow + flag for logging.
 */
async function consumeMeter(opts) {
  const {
    tenantId = 'default',
    principalId = null,
    meterId,
    capabilityId = null,
    quantity = 1,
    correlationId = null,
    metadata = {},
  } = opts;

  const decision = await checkQuota(tenantId, meterId, quantity);
  if (!decision.allowed) {
    logger.warn('Quota hard deny', {
      correlationId,
      tenantId,
      meterId,
      packageId: decision.packageId,
      used: decision.used,
      hard: decision.hard,
      reason: decision.reason,
    });
    return { ok: false, decision, event: null };
  }

  if (decision.softExceeded) {
    logger.warn('Quota soft exceeded', {
      correlationId,
      tenantId,
      meterId,
      packageId: decision.packageId,
      used: decision.used,
      soft: decision.soft,
      projected: decision.projected,
    });
  }

  const event = await recordUsageEvent({
    tenantId,
    principalId,
    meterId,
    capabilityId,
    quantity,
    correlationId,
    metadata,
  });

  return { ok: true, decision, event };
}

/**
 * Recent usage snapshot for support APIs (no PII beyond principal id already known).
 */
async function getUsageSnapshot(tenantId, packageIdOverride = null) {
  const binding = packageIdOverride
    ? { packageId: packageIdOverride }
    : await loadTenantBinding(tenantId || 'default');
  const packageId = resolvePackageId(binding);
  const limits = getLimitProfile(packageId);
  const meters = {};
  for (const meterId of Object.keys(limits)) {
    // eslint-disable-next-line no-await-in-loop
    const used = await sumUsage(tenantId || 'default', meterId);
    const profile = limits[meterId];
    meters[meterId] = {
      used,
      soft: profile.soft ?? null,
      hard: profile.hard ?? null,
      unit: profile.unit || 'count',
      window: METER_WINDOWS[meterId] || 'unknown',
    };
  }
  return {
    tenantId: tenantId || 'default',
    packageId,
    meters,
    retention:
      'Cosmos UsageEvents: retain 90 days operational (TTL recommended); dev file caps 5000 events. No billing PII in metadata.',
    evaluatedAt: new Date().toISOString(),
  };
}

/** Test helper: wipe dev events */
function _resetDevEventsForTests() {
  if (fs.existsSync(EVENTS_FILE)) fs.unlinkSync(EVENTS_FILE);
}

module.exports = {
  USAGE_EVENTS_CONTAINER,
  METER_WINDOWS,
  EVENTS_FILE,
  windowStart,
  recordUsageEvent,
  sumUsage,
  checkQuota,
  consumeMeter,
  getUsageSnapshot,
  _resetDevEventsForTests,
};
