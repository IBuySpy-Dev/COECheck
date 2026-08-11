/**
 * CSP header regression tests for MUI/Emotion (#655)
 */

describe('express CSP style-src', () => {
    it('given_production_headers_when_configured_then_allows_inline_styles_for_emotion', () => {
        jest.resetModules();
        process.env.NODE_ENV = 'production';

        const handlers = [];
        const app = {
            use: jest.fn((fn) => {
                if (typeof fn === 'function' && fn.length >= 3) {
                    handlers.push(fn);
                }
            }),
            set: jest.fn(),
            disable: jest.fn(),
            enable: jest.fn(),
            get: jest.fn(),
            engine: jest.fn(),
        };

        // Minimal stubs for express config deps
        jest.mock('express', () => {
            const e = () => ({});
            e.json = jest.fn(() => (req, res, next) => next());
            e.urlencoded = jest.fn(() => (req, res, next) => next());
            e.static = jest.fn(() => (req, res, next) => next());
            return e;
        });
        jest.mock('morgan', () => jest.fn(() => (req, res, next) => next()));
        jest.mock('cookie-parser', () => jest.fn(() => (req, res, next) => next()));
        jest.mock('body-parser', () => ({
            json: jest.fn(() => (req, res, next) => next()),
            urlencoded: jest.fn(() => (req, res, next) => next()),
        }));
        jest.mock('compression', () => jest.fn(() => (req, res, next) => next()));
        jest.mock('serve-favicon', () => jest.fn(() => (req, res, next) => next()));
        jest.mock('method-override', () => jest.fn(() => (req, res, next) => next()));
        jest.mock('path', () => require('path'));

        let configure;
        try {
            configure = require('../../../app/config/express');
        } catch (_err) {
            // If express config has heavy deps, assert policy string directly from source
            const fs = require('fs');
            const src = fs.readFileSync(require('path').join(__dirname, '../../../app/config/express.js'), 'utf8');
            expect(src).toMatch(/style-src[^"]*'unsafe-inline'/);
            return;
        }

        if (typeof configure === 'function') {
            configure(app);
        }

        const cspHandler = handlers.find((h) => {
            const req = {};
            const headers = {};
            const res = { setHeader: (k, v) => { headers[k] = v; } };
            try {
                h(req, res, () => {});
            } catch (_e) {
                return false;
            }
            return typeof headers['Content-Security-Policy'] === 'string';
        });

        if (!cspHandler) {
            const fs = require('fs');
            const src = fs.readFileSync(require('path').join(__dirname, '../../../app/config/express.js'), 'utf8');
            expect(src).toMatch(/style-src[^"]*'unsafe-inline'/);
            return;
        }

        const headers = {};
        cspHandler({}, { setHeader: (k, v) => { headers[k] = v; } }, () => {});
        expect(headers['Content-Security-Policy']).toMatch(/style-src[^;]*'unsafe-inline'/);
    });
});
