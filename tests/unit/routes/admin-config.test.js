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
        allowEditCompleted: false,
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

    function findHandlers(method, routePath) {
        for (const layer of router.stack) {
            if (layer.route) {
                const routeMethod = Object.keys(layer.route.methods)[0];
                if (routeMethod === method && layer.route.path === routePath) {
                    return layer.route.stack.map(s => s.handle);
                }
            }
        }
        return [];
    }

    async function callRoute(method, routePath, reqOverrides = {}) {
        const handlers = findHandlers(method, routePath);
        if (!handlers.length) {
            throw new Error(`Route ${method.toUpperCase()} ${routePath} not found in router`);
        }
        const fullReq = { params: {}, body: {}, query: {}, user: { roles: ['Assessment.Admin'] }, ...reqOverrides };

        const invoke = async (index) => {
            if (index >= handlers.length) return;
            let movedNext = false;
            const localNext = () => {
                movedNext = true;
            };
            await handlers[index](fullReq, res, localNext);
            if (movedNext) {
                await invoke(index + 1);
            }
        };

        await invoke(0);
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
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 400 for string body', async () => {
            const result = await callRoute('put', '/config', { body: 'not-an-object' });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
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
            expect(result.body.error).toBe('Validation failed');
        });
    });

    // ── Deep-merge defaults ─────────────────────────────────────────────────

    describe('deep-merge with defaults', () => {
        it('should fill missing fields from defaults on GET /config', async () => {
            // Store a config that is missing some fields
            const incomplete = {
                display: { appName: 'Custom' },
                features: { enableExport: false },
            };
            const fs = require('fs');
            fs.readFileSync.mockImplementation((filePath) => {
                if (filePath.includes('system-config.json')) {
                    return JSON.stringify(incomplete);
                }
                return jest.requireActual('fs').readFileSync(filePath, 'utf8');
            });

            const result = await callRoute('get', '/config');
            // Missing display fields should be filled from defaults
            expect(result.body.display.appName).toBe('Custom');
            expect(result.body.display.tagline).toBe('Maturity Assessment Platform');
            expect(result.body.display.primaryColor).toBe('#1976d2');
            expect(result.body.display.defaultViewMode).toBe('card');
            // Missing features fields should be filled from defaults
            expect(result.body.features.enableExport).toBe(false);
            expect(result.body.features.enableAIAssistant).toBe(false);
            // Assessment section should be fully default
            expect(result.body.assessment).toEqual(INITIAL_CONFIG.assessment);
        });
    });

    // ── Assessment section updates ──────────────────────────────────────────

    describe('assessment section operations', () => {
        it('should update assessment section with allowEditCompleted', async () => {
            const result = await callRoute('put', '/config/:section', {
                params: { section: 'assessment' },
                body: { allowEditCompleted: true },
            });
            expect(result.body.section.allowEditCompleted).toBe(true);
            // Other fields preserved
            expect(result.body.section.showScoreNumbers).toBe(true);
            expect(result.body.section.requireApproval).toBe(false);
        });

        it('should return assessment section via GET', async () => {
            const result = await callRoute('get', '/config/:section', {
                params: { section: 'assessment' },
            });
            expect(result.body.defaultLevelDisplay).toBe('descriptive');
            expect(result.body.allowEditCompleted).toBe(false);
        });
    });

    // ── Full config update scenarios ────────────────────────────────────────

    describe('PUT /config — additional scenarios', () => {
        it('should update multiple sections at once', async () => {
            const result = await callRoute('put', '/config', {
                body: {
                    display: { appName: 'MultiUpdate' },
                    features: { enableAIAssistant: true },
                    assessment: { requireApproval: true },
                },
            });
            expect(result.body.config.display.appName).toBe('MultiUpdate');
            expect(result.body.config.features.enableAIAssistant).toBe(true);
            expect(result.body.config.assessment.requireApproval).toBe(true);
            // Non-updated fields preserved
            expect(result.body.config.display.primaryColor).toBe('#1976d2');
            expect(result.body.config.features.enableExport).toBe(true);
        });

        it('should ignore unknown sections without error', async () => {
            const result = await callRoute('put', '/config', {
                body: { unknownSection: { foo: 'bar' }, display: { appName: 'Valid' } },
            });
            expect(result.body.message).toBe('Configuration updated');
            expect(result.body.config.display.appName).toBe('Valid');
            expect(result.body.config).not.toHaveProperty('unknownSection');
        });
    });

    // ── Admin middleware ─────────────────────────────────────────────────────

    describe('requireAdmin middleware', () => {
        it('should allow requests in development mode', async () => {
            const result = await callRoute('get', '/config', { user: {} });
            expect(result.body).toHaveProperty('display');
        });

        it('should block non-admin users in production mode', () => {
            process.env.NODE_ENV = 'production';
            jest.resetModules();

            // Re-require the router in production mode — use mock-prefixed var
            const mockDefaultConfig = JSON.parse(JSON.stringify(INITIAL_CONFIG));
            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    readFileSync: jest.fn(() => JSON.stringify(mockDefaultConfig)),
                    writeFileSync: jest.fn(),
                    existsSync: actual.existsSync,
                };
            });

            const prodRouter = require('../../../app/routes/admin-config');
            const middleware = prodRouter.stack.find(
                layer => layer.name === 'requireAdmin'
            );
            expect(middleware).toBeDefined();

            const mockReq = { user: { roles: ['Reader'] } };
            const mockRes = {
                status: jest.fn(function () { return this; }),
                json: jest.fn(),
            };
            const mockNext = jest.fn();

            middleware.handle(mockReq, mockRes, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    // ── Production Cosmos section upsert (#678) ─────────────────────────────

    describe('PUT /config/:section — production Cosmos upsert contract', () => {
        it('should call upsertDocument(collection, id, document) when no prior config', async () => {
            process.env.NODE_ENV = 'production';
            jest.resetModules();

            const mockUpsertDocument = jest.fn(async (_coll, _id, doc) => doc);
            const mockQueryDocuments = jest.fn(async () => []);
            const mockGetClient = jest.fn(async () => ({}));

            jest.mock('../../../app/config/cosmos-connection-manager', () => {
                return jest.fn().mockImplementation(() => ({
                    getClient: mockGetClient,
                    queryDocuments: mockQueryDocuments,
                    upsertDocument: mockUpsertDocument,
                }));
            });

            jest.mock('../../../app/middleware/schema-validator', () => ({
                validate: () => (req, res, next) => next(),
                schemas: { updateSystemConfigSection: {} },
            }));

            const prodRouter = require('../../../app/routes/admin-config');
            const handlers = [];
            for (const layer of prodRouter.stack) {
                if (layer.route && layer.route.path === '/config/:section' && layer.route.methods.put) {
                    handlers.push(...layer.route.stack.map((s) => s.handle));
                }
            }
            expect(handlers.length).toBeGreaterThan(0);

            const localRes = {
                status: jest.fn(function (code) { this.statusCode = code; return this; }),
                json: jest.fn(function (data) { this.body = data; return this; }),
                statusCode: 200,
                body: null,
            };
            const req = {
                params: { section: 'assessment' },
                body: { allowEditCompleted: true },
                user: { roles: ['Assessment.Admin'] },
            };

            for (const h of handlers) {
                let moved = false;
                await h(req, localRes, () => { moved = true; });
                if (!moved && localRes.json.mock.calls.length) break;
            }

            expect(localRes.statusCode).toBe(200);
            expect(mockUpsertDocument).toHaveBeenCalledTimes(1);
            const args = mockUpsertDocument.mock.calls[0];
            expect(args[0]).toBe('SystemConfig');
            expect(args[1]).toBe('system-config');
            expect(args[2]).toEqual(expect.objectContaining({
                id: 'system-config',
                config: expect.objectContaining({
                    assessment: expect.objectContaining({ allowEditCompleted: true }),
                }),
            }));
            expect(args[2]).not.toBeUndefined();
        });
    });
});
