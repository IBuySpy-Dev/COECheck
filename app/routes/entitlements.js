/**
 * Entitlements API (#585 / ADR-005).
 * GET  /me              — effective package + capabilities for caller
 * GET  /packages        — package catalog (definitions)
 * PUT  /admin/binding   — set tenant package (admin; open in development)
 */

const express = require('express');
const router = express.Router();
const {
  getEntitlementsForCaller,
  loadTenantBinding,
  saveTenantBinding,
  listPackages,
} = require('../services/entitlements-service');
const { getPackage } = require('../config/package-catalog');
const { getUsageSnapshot } = require('../services/usage-meter-service');

function callerContext(req) {
  const user = req.user || req.session?.user || {};
  return {
    tenantId:
      req.headers['x-tenant-id'] ||
      user.tenantId ||
      process.env.DEFAULT_TENANT_ID ||
      'default',
    principalId: user.oid || user.id || user.userId || null,
    role: user.role || user.userType || null,
  };
}

// GET /packages — public catalog of SKUs
router.get('/packages', (_req, res) => {
  try {
    return res.json({ packages: listPackages() });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list packages', details: err.message });
  }
});

// GET /me — entitlements for caller
router.get('/me', async (req, res) => {
  try {
    const snap = await getEntitlementsForCaller(callerContext(req));
    return res.json(snap);
  } catch (err) {
    return res.status(500).json({
      error: 'Failed to evaluate entitlements',
      details: err.message,
    });
  }
});

// GET /usage — meter snapshot (#586)
router.get('/usage', async (req, res) => {
  try {
    const ctx = callerContext(req);
    const snap = await getUsageSnapshot(ctx.tenantId);
    return res.json(snap);
  } catch (err) {
    return res.status(500).json({
      error: 'Failed to load usage',
      details: err.message,
    });
  }
});

// GET /binding — current tenant binding (admin/debug)
router.get('/binding', async (req, res) => {
  try {
    const ctx = callerContext(req);
    const binding = await loadTenantBinding(ctx.tenantId);
    return res.json(binding);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load binding', details: err.message });
  }
});

// PUT /admin/binding — { tenantId?, packageId }
router.put('/admin/binding', async (req, res) => {
  try {
    const body = req.body || {};
    const packageId = body.packageId;
    if (!packageId || !getPackage(packageId)) {
      return res.status(400).json({
        error: 'packageId must be one of: basic, premium, enterprise',
      });
    }
    const ctx = callerContext(req);
    const tenantId = body.tenantId || ctx.tenantId;
    const saved = await saveTenantBinding(tenantId, packageId);
    const snap = await getEntitlementsForCaller({ ...ctx, tenantId });
    return res.json({ binding: saved, entitlements: snap });
  } catch (err) {
    if (err.code === 'UNKNOWN_PACKAGE') {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to save binding', details: err.message });
  }
});

module.exports = router;
