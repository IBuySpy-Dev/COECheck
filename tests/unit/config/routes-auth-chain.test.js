/**
 * #596 — user-registration must run after authenticate populates req.user.
 * Asserts production secure-chain composition (no global pre-auth registration).
 */

const path = require('path');
const fs = require('fs');

describe('production auth middleware chain (#596)', () => {
  const routesPath = path.join(__dirname, '../../../app/config/routes.js');
  const secureChainPath = path.join(__dirname, '../../../app/middleware/secure-chain.js');
  let routesSource;
  let chainSource;

  beforeAll(() => {
    routesSource = fs.readFileSync(routesPath, 'utf8');
    chainSource = fs.readFileSync(secureChainPath, 'utf8');
  });

  it('exports a secure-chain helper used by production routes', () => {
    expect(fs.existsSync(secureChainPath)).toBe(true);
    expect(chainSource).toMatch(/require\(['"]\.\/authenticate['"]\)/);
    expect(chainSource).toMatch(/require\(['"]\.\/enrich-roles['"]\)/);
    expect(chainSource).toMatch(/require\(['"]\.\/user-registration['"]\)/);
    const authIdx = chainSource.indexOf("require('./authenticate')");
    const regIdx = chainSource.indexOf("require('./user-registration')");
    expect(authIdx).toBeGreaterThanOrEqual(0);
    expect(regIdx).toBeGreaterThan(authIdx);
  });

  it('does not mount user-registration globally before the v1 router in production branch', () => {
    const productionSection = routesSource.split('Using production routes')[1] || '';
    const beforeV1Mount =
      productionSection.split('app.use("/api/v1"')[0] ||
      productionSection.split("app.use('/api/v1'")[0] ||
      '';
    expect(beforeV1Mount).not.toMatch(
      /app\.use\(\s*require\(["']\.\.\/middleware\/user-registration["']\)\s*\)/
    );
  });

  it('wires protected production routes through secure-chain', () => {
    expect(routesSource).toMatch(/middleware\/secure-chain/);
    expect(routesSource).toMatch(/\.\.\.secure/);
    expect(routesSource).toMatch(/v1\.use\("\/user", \.\.\.secure/);
  });

  it('mounts entitlements via ...secure in production (no bare authenticate refs) (#665)', () => {
    const productionSection = routesSource.split('Using production routes')[1] || '';
    expect(productionSection).toMatch(/v1\.use\("\/entitlements", \.\.\.secure/);
    // Bare authenticate/enrichRoles identifiers crash Node at require-time in ACA.
    expect(productionSection).not.toMatch(
      /v1\.use\("\/entitlements"[^;]*\bauthenticate\b/
    );
    expect(productionSection).not.toMatch(
      /v1\.use\("\/entitlements"[^;]*\benrichRoles\b/
    );
  });

  
  it('secure-chain runs registration only when req.user is already set', () => {
    const calls = [];

    jest.isolateModules(() => {
      jest.doMock(require.resolve('../../../app/middleware/authenticate'), () => (req, _res, next) => {
        calls.push('authenticate');
        req.user = {
          _json: { oid: 'oid-1' },
          roles: ['Assessment.Admin'],
        };
        next();
      });
      jest.doMock(require.resolve('../../../app/middleware/enrich-roles'), () => (_req, _res, next) => {
        calls.push('enrichRoles');
        next();
      });
      jest.doMock(require.resolve('../../../app/middleware/user-registration'), () => (req, _res, next) => {
        calls.push('userRegistration');
        expect(req.user).toBeDefined();
        next();
      });

      const chain = require('../../../app/middleware/secure-chain');
      const req = { headers: {}, path: '/api/v1/user' };
      const res = {};
      let idx = 0;
      const run = () => {
        if (idx >= chain.length) return;
        const mw = chain[idx++];
        mw(req, res, run);
      };
      run();
    });

    expect(calls).toEqual(['authenticate', 'enrichRoles', 'userRegistration']);
  });
});
