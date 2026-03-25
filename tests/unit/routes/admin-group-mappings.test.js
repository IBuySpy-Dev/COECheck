/**
 * Tests for admin-group-mappings routes
 * Validates CRUD operations for group-to-role mappings and settings.
 */

const path = require('path');
const fs = require('fs');

// Sample mappings data
const INITIAL_MAPPINGS = {
    mappings: [
        { groupId: '00000000-0000-0000-0000-000000000001', groupName: 'Admins', role: 'Assessment.Admin', description: 'Admin access' },
        { groupId: '00000000-0000-0000-0000-000000000002', groupName: 'Contributors', role: 'Assessment.Contributor', description: 'Contributor access' },
    ],
    settings: {
        enabled: true,
        source: 'groups',
        fallbackToDirectRoles: true,
    },
};

describe('admin-group-mappings routes', () => {
    let router;
    let req, res, next;
    let mockMappingsData;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        // Deep copy so each test gets a fresh copy
        mockMappingsData = JSON.parse(JSON.stringify(INITIAL_MAPPINGS));

        jest.resetModules();

        // Mock fs
        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                readFileSync: jest.fn((filePath, encoding) => {
                    if (filePath.includes('group-role-mappings.json')) {
                        return JSON.stringify(mockMappingsData);
                    }
                    if (filePath.includes('feature-flags.json')) {
                        return JSON.stringify({
                            flags: {
                                'user-management': { enabled: true, status: 'experimental' },
                            }
                        });
                    }
                    return actual.readFileSync(filePath, encoding);
                }),
                writeFileSync: jest.fn((filePath, data) => {
                    if (filePath.includes('group-role-mappings.json')) {
                        mockMappingsData = JSON.parse(data);
                    }
                }),
                existsSync: actual.existsSync,
            };
        });

        // Mock enrich-roles clearCache
        jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'middleware', 'enrich-roles'), () => ({
            clearCache: jest.fn(),
            loadMappings: jest.fn(),
        }), { virtual: true });

        // Mock logger to avoid Winston setImmediate issues in test environment
        jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'logger'), () => ({
            logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
            withReq: jest.fn((req, meta) => meta || {}),
        }), { virtual: true });

        // Load the router
        router = require('../../../app/routes/admin-group-mappings');

        // Express mock helpers
        res = {
            status: jest.fn(function(code) { this.statusCode = code; return this; }),
            json: jest.fn(function(data) { this.body = data; return this; }),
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

    /**
     * Helper to find and invoke a route handler from the express router.
     */
    function findHandler(method, routePath) {
        // Express routers store routes in router.stack
        for (const layer of router.stack) {
            if (layer.route) {
                const routeMethod = Object.keys(layer.route.methods)[0];
                if (routeMethod === method && layer.route.path === routePath) {
                    // Return the last handler (skip middleware like requireFlag)
                    const handlers = layer.route.stack.map(s => s.handle);
                    return handlers[handlers.length - 1];
                }
            }
        }
        return null;
    }

    /**
     * Helper to invoke a route handler, skipping middleware (requireFlag).
     * We directly call the route handler function.
     */
    async function callRoute(method, routePath, reqOverrides = {}) {
        const handler = findHandler(method, routePath);
        if (!handler) {
            throw new Error(`Route ${method.toUpperCase()} ${routePath} not found in router`);
        }
        const fullReq = { params: {}, body: {}, query: {}, ...reqOverrides };
        await handler(fullReq, res, next);
        return { status: res.statusCode, body: res.body };
    }

    describe('GET / — list all group-role mappings', () => {
        it('should return all mappings', async () => {
            const result = await callRoute('get', '/');
            expect(res.json).toHaveBeenCalled();
            expect(result.body).toHaveLength(2);
            expect(result.body[0].groupId).toBe('00000000-0000-0000-0000-000000000001');
            expect(result.body[1].role).toBe('Assessment.Contributor');
        });
    });

    describe('POST / — add a new mapping', () => {
        it('should add a new mapping', async () => {
            const newMapping = {
                groupId: '00000000-0000-0000-0000-000000000003',
                groupName: 'Readers',
                role: 'Assessment.Reader',
                description: 'Read-only',
            };

            const result = await callRoute('post', '/', { body: newMapping });
            expect(res.statusCode).toBe(201);
            expect(result.body.groupId).toBe('00000000-0000-0000-0000-000000000003');
            expect(result.body.role).toBe('Assessment.Reader');

            // Verify it was written
            expect(mockMappingsData.mappings).toHaveLength(3);
        });

        it('should reject duplicate groupId', async () => {
            const duplicate = {
                groupId: '00000000-0000-0000-0000-000000000001',
                groupName: 'Duplicate Admins',
                role: 'Assessment.Admin',
            };

            const result = await callRoute('post', '/', { body: duplicate });
            expect(res.statusCode).toBe(409);
            expect(result.body.error).toContain('already exists');
        });

        it('should validate role is one of the valid roles', async () => {
            const badRole = {
                groupId: '00000000-0000-0000-0000-000000000099',
                groupName: 'Bad Role Group',
                role: 'Invalid.Role',
            };

            const result = await callRoute('post', '/', { body: badRole });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Invalid role');
        });

        it('should reject invalid groupId format', async () => {
            const badId = {
                groupId: 'not-a-uuid',
                groupName: 'Bad ID Group',
                role: 'Assessment.Reader',
            };

            const result = await callRoute('post', '/', { body: badId });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Invalid or missing groupId');
        });
    });

    describe('PUT /:groupId — update a mapping', () => {
        it('should update an existing mapping', async () => {
            const result = await callRoute('put', '/:groupId', {
                params: { groupId: '00000000-0000-0000-0000-000000000001' },
                body: { role: 'Assessment.Contributor', groupName: 'Updated Admins' },
            });

            expect(res.json).toHaveBeenCalled();
            expect(result.body.role).toBe('Assessment.Contributor');
            expect(result.body.groupName).toBe('Updated Admins');
        });

        it('should return 404 for non-existent groupId', async () => {
            const result = await callRoute('put', '/:groupId', {
                params: { groupId: '00000000-0000-0000-0000-999999999999' },
                body: { role: 'Assessment.Reader' },
            });

            expect(res.statusCode).toBe(404);
        });

        it('should reject invalid role on update', async () => {
            const result = await callRoute('put', '/:groupId', {
                params: { groupId: '00000000-0000-0000-0000-000000000001' },
                body: { role: 'Bad.Role' },
            });

            expect(res.statusCode).toBe(400);
        });
    });

    describe('DELETE /:groupId — remove a mapping', () => {
        it('should remove an existing mapping', async () => {
            const result = await callRoute('delete', '/:groupId', {
                params: { groupId: '00000000-0000-0000-0000-000000000001' },
            });

            expect(result.body.success).toBe(true);
            expect(mockMappingsData.mappings).toHaveLength(1);
        });

        it('should return 404 for non-existent groupId', async () => {
            const result = await callRoute('delete', '/:groupId', {
                params: { groupId: '00000000-0000-0000-0000-999999999999' },
            });

            expect(res.statusCode).toBe(404);
        });
    });

    describe('GET /settings — get RBAC settings', () => {
        it('should return current settings', async () => {
            const result = await callRoute('get', '/settings');
            expect(result.body.enabled).toBe(true);
            expect(result.body.source).toBe('groups');
            expect(result.body.fallbackToDirectRoles).toBe(true);
        });
    });

    describe('PUT /settings — update RBAC settings', () => {
        it('should update settings', async () => {
            const result = await callRoute('put', '/settings', {
                body: { enabled: false, fallbackToDirectRoles: false },
            });

            expect(result.body.enabled).toBe(false);
            expect(result.body.fallbackToDirectRoles).toBe(false);
            // Source should remain unchanged since we didn't send it
            expect(result.body.source).toBe('groups');
        });
    });
});
