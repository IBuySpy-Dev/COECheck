/**
 * Middleware: enforce package meter hard limits before handler (#586).
 * Soft exceed allows through and sets req.meterSoftExceeded.
 */

const { consumeMeter, checkQuota } = require('../services/usage-meter-service');
const { logger, withReq } = require('../utility/logger');

function tenantFromReq(req) {
  return (
    req.headers?.['x-tenant-id'] ||
    req.user?.tenantId ||
    process.env.DEFAULT_TENANT_ID ||
    'default'
  );
}

function principalFromReq(req) {
  const user = req.user || {};
  return user.oid || user.id || user.userId || null;
}

/**
 * Check-only (no increment). Use when usage is recorded after success.
 * @param {string} meterId
 * @param {{ quantity?: number|function, capabilityId?: string }} [opts]
 */
function requireMeter(meterId, opts = {}) {
  return async function requireMeterMiddleware(req, res, next) {
    try {
      const quantity =
        typeof opts.quantity === 'function' ? opts.quantity(req) : opts.quantity || 1;
      const tenantId = tenantFromReq(req);
      const decision = await checkQuota(tenantId, meterId, quantity);
      req.meterDecision = decision;
      req.meterSoftExceeded = decision.softExceeded === true;

      if (!decision.allowed) {
        logger.warn(
          'Meter hard-block',
          withReq(req, {
            meterId,
            packageId: decision.packageId,
            used: decision.used,
            hard: decision.hard,
            reason: decision.reason,
          })
        );
        return res.status(429).json({
          error: 'Package limit exceeded',
          code: 'QUOTA_HARD_EXCEEDED',
          meterId,
          packageId: decision.packageId,
          used: decision.used,
          hard: decision.hard,
          degradeMode: 'hard-block',
        });
      }

      if (decision.softExceeded) {
        logger.warn(
          'Meter soft exceed',
          withReq(req, {
            meterId,
            packageId: decision.packageId,
            used: decision.used,
            soft: decision.soft,
          })
        );
      }

      return next();
    } catch (err) {
      logger.error('Meter evaluation error (fail closed)', withReq(req, {
        meterId,
        error: err && err.message ? err.message : 'unknown',
      }));
      return res.status(503).json({
        error: 'Quota service unavailable',
        code: 'QUOTA_EVALUATION_ERROR',
        meterId,
      });
    }
  };
}

/**
 * Check + consume on entry (pre-increment). Prefer post-success record for expensive ops.
 */
function consumeMeterMiddleware(meterId, opts = {}) {
  return async function consumeMeterMw(req, res, next) {
    try {
      const quantity =
        typeof opts.quantity === 'function' ? opts.quantity(req) : opts.quantity || 1;
      const result = await consumeMeter({
        tenantId: tenantFromReq(req),
        principalId: principalFromReq(req),
        meterId,
        capabilityId: opts.capabilityId || null,
        quantity,
        correlationId: req.correlationId || null,
      });
      req.meterDecision = result.decision;
      req.meterEvent = result.event;
      req.meterSoftExceeded = result.decision.softExceeded === true;

      if (!result.ok) {
        return res.status(429).json({
          error: 'Package limit exceeded',
          code: 'QUOTA_HARD_EXCEEDED',
          meterId,
          packageId: result.decision.packageId,
          used: result.decision.used,
          hard: result.decision.hard,
          degradeMode: 'hard-block',
        });
      }
      return next();
    } catch (err) {
      logger.error('Meter consume error (fail closed)', withReq(req, {
        meterId,
        error: err && err.message ? err.message : 'unknown',
      }));
      return res.status(503).json({
        error: 'Quota service unavailable',
        code: 'QUOTA_EVALUATION_ERROR',
        meterId,
      });
    }
  };
}

module.exports = requireMeter;
module.exports.requireMeter = requireMeter;
module.exports.consumeMeterMiddleware = consumeMeterMiddleware;
module.exports.tenantFromReq = tenantFromReq;
module.exports.principalFromReq = principalFromReq;
