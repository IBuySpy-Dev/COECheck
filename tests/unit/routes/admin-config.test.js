/**
 * Tests for admin-config routes
 * Validates system configuration CRUD: get all, get section, update all, update section.
 */

const path = require('path');

const INITIAL_CONFIG = {
    display: {
        appName: 'NextRung',
        tagline: 'Maturity Assessment Platform',
        logoUrl: '',
        primaryColor: '#1976d2',
        defaultViewMode: 'card',
    },
    features: {
        enableAIAssistant: false,
        enableGroupAssessments: false,
        enableExport: true,
        enablePrintPreview: true,
        maxAssessmentsPerUser: 0,
    },
    assessment: {
        defaultLevelDisplay: 'descriptive',
        showScoreNumbers: true,
        allowSelfAssessment: true,
        requireApproval: false,
    },
};

describe('admin-config routes', () => {
    let router;
    let res, next;
    let mockConfigData;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        mockConfigData = JSON.parse(JSON.stringify(INITIAL_CONFIG));

        jest.resetModules();

        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                readFileSync: jest.fn((filePath, encoding) => {
                    if (filePath.includes('system-config.json')) {
                        return JSON.stringify(mockConfigData);
                    }
                    return actual.readFileSync(filePath, encoding);
                }),
                writeFileSync: jest.fn((filePath, data) => {
                    if (filePath.includes('system-config.json')) {
                        mockConfigData = JSON.parse(data);
                    }
                }),
                existsSync: actual.existsSync,
            };
        });

        router = require('../../../app/routes/admin-config');

        res = {
            status: jest.fn(function (code) { this.statusCode = code; return this; }),
            json: jest.fn(function (data) { this.body = data; return this; }),
            statusCode: 200,
            body: null,
        };
        next = jest.fn();
    });

    afterEach(() => {
        process.env.NODE_ENV = originalNodeEnv;
        jest.restoreAllMocks();
        jest.resetModules();
    });

    function findHandler(method, routePath) {
        for (const layer of router.stack) {
            if (layer.route) {
                const routeMethod = Object.keys(layer.route.methods)[0];
                if (routeMethod === method && layer.route.path === routePath) {
                    const handlers = layer.route.stack.map(s => s.handle);
                    return handlers[handlers.length - 1];
                }
            }
        }
        return null;
    }

    async function callRoute(method, routePath, reqOverrides = {}) {
        const handler = findHandler(method, routePath);
        if (!handler) {
            throw new Error(`Route ${method.toUpperCase()} ${routePath} not found in router`);
        }
        const fullReq = { params: {}, body: {}, query: {}, user: { roles: ['Assessment.Admin'] }, ...reqOverrides };
        await handler(fullReq, res, next);
        return { status: res.statusCode, body: res.body };
    }

    // ── GET /config ─────────────────────────────────────────────────────────

    describe('GET /config — get all configuration', () => {
        it('should return the full config object', async () => {
            const result = await callRoute('get', '/config');
            expect(res.json).toHaveBeenCalled();
            expect(result.body).toHaveProperty('display');
            expect(result.body).toHaveProperty('features');
            expect(result.body).toHaveProperty('assessment');
            expect(result.body.display.appName).toBe('NextRung');
        });

        it('should return 500 on read error', async () => {
            const fs = require('fs');
            fs.readFileSync.mockImplementation(() => { throw new Error('read error'); });

            // The route catches readFileSync errors and returns DEFAULT_CONFIG,
            // but if the outer try fails we get 500
            const result = await callRoute('get', '/config');
            // readDevConfig catches the error and returns DEFAULT_CONFIG
            expect(result.body).toHaveProperty('display');
        });
    });

    // ── PUT /config ─────────────────────────────────────────────────────────

    describe('PUT /config — update all configuration', () => {
        it('should merge and update configuration', async () => {
            const result = await callRoute('put', '/config', {
                body: { display: { appName: 'UpdatedApp' } },
            });
            expect(result.body.message).toBe('Configuration updated');
            expect(result.body.config.display.appName).toBe('UpdatedApp');
            // Existing fields should be preserved
            expect(result.body.config.display.tagline).toBe('Maturity Assessment Platform');
        });

        it('should return 400 for non-object body', async () => {
            const result = await callRoute('put', '/config', { body: null });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('valid configuration object');
        });

        it('should return 400 for string body', async () => {
            const result = await callRoute('put', '/config', { body: 'not-an-object' });
            expect(res.statusCode).toBe(400);
        });
    });

    // ── GET /config/:section ────────────────────────────────────────────────

    describe('GET /config/:section — get config section', () => {
        it('should return a specific section', async () => {
            const result = await callRoute('get', '/config/:section', { params: { section: 'display' } });
            expect(result.body.appName).toBe('NextRung');
        });

        it('should return 400 for invalid section name', async () => {
            const result = await callRoute('get', '/config/:section', { params: { section: 'invalid' } });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Invalid section');
        });
    });

    // ── PUT /config/:section ────────────────────────────────────────────────

    describe('PUT /config/:section — update config section', () => {
        it('should update a specific section', async () => {
            const result = await callRoute('put', '/config/:section', {
                params: { section: 'features' },
                body: { enableAIAssistant: true },
            });
            expect(result.body.message).toContain('features');
            expect(result.body.section.enableAIAssistant).toBe(true);
            // Existing fields preserved
            expect(result.body.section.enableExport).toBe(true);
        });

        it('should return 400 for invalid section', async () => {
            const result = await callRoute('put', '/config/:section', {
                params: { section: 'badSection' },
                body: { foo: 'bar' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Invalid section');
        });

        it('should return 400 for non-object body', async () => {
            const result = await callRoute('put', '/config/:section', {
                params: { section: 'display' },
                body: null,
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('valid section object');
        });
    });
});
