/**
 * Tests for admin-users routes
 * Validates user listing, lookup, role updates, status changes, and activity log.
 */

const path = require('path');

const INITIAL_USERS = [
    { id: 'user-1', displayName: 'Alice Admin', email: 'alice@test.com', role: 'Assessment.Admin', status: 'active' },
    { id: 'user-2', displayName: 'Bob Contrib', email: 'bob@test.com', role: 'Assessment.Contributor', status: 'active' },
    { id: 'user-3', displayName: 'Charlie Reader', email: 'charlie@test.com', role: 'Assessment.Reader', status: 'inactive' },
];

describe('admin-users routes', () => {
    let router;
    let req, res, next;
    let mockUsersData;
    let originalNodeEnv;
    let mockLogActivity, mockGetActivities;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        mockUsersData = JSON.parse(JSON.stringify(INITIAL_USERS));

        jest.resetModules();

        // Mock fs
        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                readFileSync: jest.fn((filePath, encoding) => {
                    if (filePath.includes('users.json')) {
                        return JSON.stringify(mockUsersData);
                    }
                    return actual.readFileSync(filePath, encoding);
                }),
                writeFileSync: jest.fn((filePath, data) => {
                    if (filePath.includes('users.json')) {
                        mockUsersData = JSON.parse(data);
                    }
                }),
                existsSync: jest.fn((filePath) => {
                    if (filePath.includes('users.json')) return true;
                    return actual.existsSync(filePath);
                }),
            };
        });

        // Mock activity-logger
        mockLogActivity = jest.fn().mockResolvedValue(undefined);
        mockGetActivities = jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 50 });
        jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'activity-logger'), () => ({
            logActivity: mockLogActivity,
            getActivities: mockGetActivities,
            ACTIONS: {
                LOGIN: 'LOGIN',
                ROLE_CHANGE: 'ROLE_CHANGE',
                USER_DEACTIVATE: 'USER_DEACTIVATE',
                USER_ACTIVATE: 'USER_ACTIVATE',
                USER_REGISTER: 'USER_REGISTER',
            },
        }), { virtual: true });

        // Mock logger to avoid Winston setImmediate issues in test environment
        jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'logger'), () => ({
            logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
            withReq: jest.fn((req, meta) => meta || {}),
        }), { virtual: true });

        router = require('../../../app/routes/admin-users');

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
        const fullReq = { params: {}, body: {}, query: {}, user: { id: 'admin-1' }, ...reqOverrides };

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

    // ── GET /users ──────────────────────────────────────────────────────────

    describe('GET /users — list all users', () => {
        it('should return paginated users', async () => {
            const result = await callRoute('get', '/users');
            expect(res.json).toHaveBeenCalled();
            expect(result.body.items).toHaveLength(3);
            expect(result.body.total).toBe(3);
            expect(result.body.page).toBe(1);
        });

        it('should filter users by search query', async () => {
            const result = await callRoute('get', '/users', { query: { search: 'alice' } });
            expect(result.body.items).toHaveLength(1);
            expect(result.body.items[0].displayName).toBe('Alice Admin');
        });

        it('should return empty results for no match', async () => {
            const result = await callRoute('get', '/users', { query: { search: 'nonexistent' } });
            expect(result.body.items).toHaveLength(0);
            expect(result.body.total).toBe(0);
        });

        it('should paginate results', async () => {
            const result = await callRoute('get', '/users', { query: { page: '1', pageSize: '2' } });
            expect(result.body.items).toHaveLength(2);
            expect(result.body.totalPages).toBe(2);
        });

        it('should return 500 on data read error', async () => {
            const fs = require('fs');
            fs.existsSync.mockReturnValue(true);
            fs.readFileSync.mockImplementation(() => { throw new Error('read error'); });

            const result = await callRoute('get', '/users');
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toContain('Failed to list users');
        });
    });

    // ── GET /users/:id ──────────────────────────────────────────────────────

    describe('GET /users/:id — get single user', () => {
        it('should return a user by ID', async () => {
            const result = await callRoute('get', '/users/:id', { params: { id: 'user-1' } });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.displayName).toBe('Alice Admin');
        });

        it('should return 404 for non-existent user', async () => {
            const result = await callRoute('get', '/users/:id', { params: { id: 'user-999' } });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toContain('User not found');
        });
    });

    // ── PUT /users/:id/role ─────────────────────────────────────────────────

    describe('PUT /users/:id/role — update user role', () => {
        it('should update role for an existing user', async () => {
            const result = await callRoute('put', '/users/:id/role', {
                params: { id: 'user-2' },
                body: { role: 'Assessment.Admin' },
            });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.role).toBe('Assessment.Admin');
            expect(mockLogActivity).toHaveBeenCalled();
        });

        it('should return 400 for invalid role', async () => {
            const result = await callRoute('put', '/users/:id/role', {
                params: { id: 'user-1' },
                body: { role: 'Invalid.Role' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 400 for missing role', async () => {
            const result = await callRoute('put', '/users/:id/role', {
                params: { id: 'user-1' },
                body: {},
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 404 for non-existent user', async () => {
            const result = await callRoute('put', '/users/:id/role', {
                params: { id: 'user-999' },
                body: { role: 'Assessment.Admin' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── PUT /users/:id/status ───────────────────────────────────────────────

    describe('PUT /users/:id/status — update user status', () => {
        it('should activate a user', async () => {
            const result = await callRoute('put', '/users/:id/status', {
                params: { id: 'user-3' },
                body: { status: 'active' },
            });
            expect(result.body.status).toBe('active');
            expect(mockLogActivity).toHaveBeenCalled();
        });

        it('should deactivate a user', async () => {
            const result = await callRoute('put', '/users/:id/status', {
                params: { id: 'user-1' },
                body: { status: 'inactive' },
            });
            expect(result.body.status).toBe('inactive');
        });

        it('should return 400 for invalid status', async () => {
            const result = await callRoute('put', '/users/:id/status', {
                params: { id: 'user-1' },
                body: { status: 'banned' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 404 for non-existent user', async () => {
            const result = await callRoute('put', '/users/:id/status', {
                params: { id: 'user-999' },
                body: { status: 'active' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── GET /users/:id/groups ───────────────────────────────────────────────

    describe('GET /users/:id/groups — get user group-derived roles', () => {
        it('should return group info for a user', async () => {
            jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'middleware', 'enrich-roles'), () => ({
                loadMappings: jest.fn().mockResolvedValue({
                    mappings: [
                        { groupId: 'g1', groupName: 'Admins', role: 'Assessment.Admin' },
                    ],
                    settings: { enabled: true },
                }),
            }), { virtual: true });

            // Re-require router with the new mock
            jest.resetModules();
            // Re-apply the fs mock
            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    readFileSync: jest.fn((filePath) => {
                        if (filePath.includes('users.json')) return JSON.stringify(mockUsersData);
                        return actual.readFileSync(filePath);
                    }),
                    writeFileSync: jest.fn(),
                    existsSync: jest.fn(() => true),
                };
            });
            jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'activity-logger'), () => ({
                logActivity: jest.fn().mockResolvedValue(undefined),
                getActivities: jest.fn().mockResolvedValue({ items: [], total: 0 }),
                ACTIONS: { ROLE_CHANGE: 'ROLE_CHANGE', USER_ACTIVATE: 'USER_ACTIVATE', USER_DEACTIVATE: 'USER_DEACTIVATE' },
            }), { virtual: true });

            const freshRouter = require('../../../app/routes/admin-users');
            const handler = findHandlerFromRouter(freshRouter, 'get', '/users/:id/groups');
            const freshRes = {
                status: jest.fn(function (code) { this.statusCode = code; return this; }),
                json: jest.fn(function (data) { this.body = data; return this; }),
                statusCode: 200,
                body: null,
            };
            await handler({ params: { id: 'user-1' }, query: {}, user: {} }, freshRes, jest.fn());
            expect(freshRes.body.userId).toBe('user-1');
            expect(freshRes.body.source).toBe('groups');
        });

        it('should return 404 for non-existent user', async () => {
            jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'middleware', 'enrich-roles'), () => ({
                loadMappings: jest.fn().mockResolvedValue({ mappings: [], settings: { enabled: true } }),
            }), { virtual: true });

            const result = await callRoute('get', '/users/:id/groups', { params: { id: 'user-999' } });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── GET /activity ───────────────────────────────────────────────────────

    describe('GET /activity — activity log', () => {
        it('should return activity log', async () => {
            const result = await callRoute('get', '/activity');
            expect(mockGetActivities).toHaveBeenCalled();
            expect(result.body).toHaveProperty('items');
        });

        it('should pass query params to getActivities', async () => {
            await callRoute('get', '/activity', {
                query: { page: '2', pageSize: '10', userId: 'user-1', action: 'ROLE_CHANGE' },
            });
            expect(mockGetActivities).toHaveBeenCalledWith(
                expect.objectContaining({ page: 2, pageSize: 10, userId: 'user-1', action: 'ROLE_CHANGE' })
            );
        });

        it('should return 500 on error', async () => {
            mockGetActivities.mockRejectedValue(new Error('db error'));
            const result = await callRoute('get', '/activity');
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toContain('Failed to get activity log');
        });
    });

    function findHandlerFromRouter(routerObj, method, routePath) {
        for (const layer of routerObj.stack) {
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
});
