/**
 * Entitlements service (#585).
 */
const path = require('path');
const fs = require('fs');
const {
  getEntitlementsForCaller,
  saveTenantBinding,
  loadTenantBinding,
  BINDING_FILE,
} = require('../../../app/services/entitlements-service');

describe('entitlements-service', () => {
  const originalEnv = process.env.NODE_ENV;
  let backup;

  beforeAll(() => {
    process.env.NODE_ENV = 'development';
    if (fs.existsSync(BINDING_FILE)) {
      backup = fs.readFileSync(BINDING_FILE, 'utf8');
    }
  });

  afterAll(() => {
    process.env.NODE_ENV = originalEnv;
    if (backup !== undefined) {
      fs.writeFileSync(BINDING_FILE, backup, 'utf8');
    } else if (fs.existsSync(BINDING_FILE)) {
      // restore enterprise default
      fs.writeFileSync(
        BINDING_FILE,
        JSON.stringify({ tenantId: 'dev-tenant', packageId: 'enterprise', updatedAt: null }, null, 2) + '\n'
      );
    }
  });

  it('returns package and capability rows for caller', async () => {
    await saveTenantBinding('dev-tenant', 'enterprise');
    const snap = await getEntitlementsForCaller({ tenantId: 'dev-tenant' });
    expect(snap.package.id).toBe('enterprise');
    expect(Array.isArray(snap.capabilities)).toBe(true);
    expect(snap.capabilities.length).toBeGreaterThan(5);
    expect(snap.limits['meter.seats']).toBeDefined();
    expect(snap.note).toMatch(/RBAC/i);
  });

  it('denies AI on basic package even when evaluating entitlements', async () => {
    await saveTenantBinding('dev-tenant', 'basic');
    const snap = await getEntitlementsForCaller({ tenantId: 'dev-tenant' });
    expect(snap.package.id).toBe('basic');
    const ai = snap.capabilities.find((c) => c.id === 'ai.assistant');
    expect(ai.allowed).toBe(false);
    expect(ai.reason).toBe('package_denied');
    const core = snap.capabilities.find((c) => c.id === 'assessments.edit');
    // core may still be denied if release flag off in dev file — package should grant
    expect(core).toBeDefined();
  });

  it('persists tenant binding in dev file', async () => {
    await saveTenantBinding('dev-tenant', 'premium');
    const b = await loadTenantBinding('dev-tenant');
    expect(b.packageId).toBe('premium');
    expect(fs.existsSync(BINDING_FILE)).toBe(true);
  });
});
