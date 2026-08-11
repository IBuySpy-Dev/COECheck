/**
 * Usage meter service — under/over limit (#586)
 */

const path = require('path');
const fs = require('fs');

process.env.NODE_ENV = 'development';

const {
  checkQuota,
  consumeMeter,
  sumUsage,
  getUsageSnapshot,
  _resetDevEventsForTests,
  EVENTS_FILE,
} = require('../../../app/services/usage-meter-service');

const BINDING_FILE = path.join(
  __dirname,
  '../../../app/config/dev-fallback/coecheck/data/tenant-entitlement.json'
);

function writeBinding(packageId) {
  fs.writeFileSync(
    BINDING_FILE,
    JSON.stringify(
      {
        tenantId: 'test-tenant',
        packageId,
        updatedAt: new Date().toISOString(),
      },
      null,
      2
    ) + '\n'
  );
}

describe('usage-meter-service', () => {
  const prevBinding = fs.existsSync(BINDING_FILE)
    ? fs.readFileSync(BINDING_FILE, 'utf8')
    : null;

  beforeEach(() => {
    _resetDevEventsForTests();
    writeBinding('basic');
  });

  afterAll(() => {
    _resetDevEventsForTests();
    if (prevBinding) fs.writeFileSync(BINDING_FILE, prevBinding);
  });

  it('allows under hard limit and records usage', async () => {
    writeBinding('premium');
    const first = await consumeMeter({
      tenantId: 'test-tenant',
      meterId: 'meter.assessments.month',
      quantity: 1,
      correlationId: 'c1',
    });
    expect(first.ok).toBe(true);
    expect(first.decision.hardExceeded).toBe(false);
    const used = await sumUsage('test-tenant', 'meter.assessments.month');
    expect(used).toBe(1);
  });

  it('hard-blocks when projected exceeds hard limit', async () => {
    writeBinding('basic');
    // basic hard assessments.month = 50 — burn to hard
    for (let i = 0; i < 50; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await consumeMeter({
        tenantId: 'test-tenant',
        meterId: 'meter.assessments.month',
        quantity: 1,
      });
    }
    const blocked = await consumeMeter({
      tenantId: 'test-tenant',
      meterId: 'meter.assessments.month',
      quantity: 1,
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.decision.hardExceeded).toBe(true);
    expect(blocked.decision.reason).toBe('quota_hard_exceeded');
  });

  it('hard-blocks AI on basic package (hard=0)', async () => {
    writeBinding('basic');
    const decision = await checkQuota('test-tenant', 'meter.ai.calls.day', 1);
    expect(decision.allowed).toBe(false);
    expect(decision.hard).toBe(0);
    expect(decision.hardExceeded).toBe(true);
  });

  it('flags soft exceed while still allowing under hard', async () => {
    writeBinding('basic');
    // soft=25 hard=50 for assessments.month
    for (let i = 0; i < 25; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await consumeMeter({
        tenantId: 'test-tenant',
        meterId: 'meter.assessments.month',
        quantity: 1,
      });
    }
    const soft = await checkQuota('test-tenant', 'meter.assessments.month', 1);
    expect(soft.allowed).toBe(true);
    expect(soft.softExceeded).toBe(true);
    expect(soft.reason).toBe('quota_soft_exceeded');
  });

  it('returns usage snapshot with retention note', async () => {
    writeBinding('premium');
    await consumeMeter({
      tenantId: 'test-tenant',
      meterId: 'meter.ai.calls.day',
      quantity: 2,
    });
    const snap = await getUsageSnapshot('test-tenant');
    expect(snap.packageId).toBe('premium');
    expect(snap.meters['meter.ai.calls.day'].used).toBe(2);
    expect(snap.retention).toMatch(/90 days/i);
    expect(fs.existsSync(EVENTS_FILE)).toBe(true);
  });
});
