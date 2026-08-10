/**
 * Regression: Express 5 + path-to-regexp v8 reject bare '*' catch-alls.
 * Bare app.get('*') crashes process at route registration (ACA CrashLoopBackOff).
 * @see https://github.com/IBuySpy-Dev/COECheck/issues/562
 */
const express = require('express');

describe('SPA fallback path registration (Express 5)', () => {
  test('given_express5_when_register_bare_star_then_throws_path_error', () => {
    const app = express();
    expect(() => {
      app.get('*', (_req, res) => res.end());
    }).toThrow(/Missing parameter name|pathToRegexpError|\*/i);
  });

  test('given_express5_when_register_named_wildcard_then_succeeds', () => {
    const app = express();
    expect(() => {
      app.get('/{*path}', (_req, res) => res.end());
    }).not.toThrow();
  });

  test('given_server_source_when_spa_fallback_present_then_uses_named_wildcard', () => {
    const fs = require('fs');
    const path = require('path');
    const serverSrc = fs.readFileSync(
      path.resolve(__dirname, '../../app/server.js'),
      'utf8'
    );
    expect(serverSrc).toMatch(/app\.get\(\s*['"`]\//);
    expect(serverSrc).toMatch(/\{\*path\}/);
    expect(serverSrc).not.toMatch(/app\.get\(\s*['"`]\*['"`]/);
  });
});
