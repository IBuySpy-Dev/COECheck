/**
 * Tests for admin-teams routes
 * Validates team CRUD, member management, and activity logging.
 */

const path = require('path');

const INITIAL_TEAMS = [
    {
        id: 'team-1',
        name: 'Platform Engineering',
        description: 'Core platform team',
        members: [
            { userId: 'user-1', displayName: 'Alice Admin', email: 'alice@test.com', joinedAt: '2024-01-20T10:00:00Z' },
        ],
        createdBy: 'admin-1',
        createdAt: '2024-01-20T10:00:00Z',
        updatedAt: '2024-01-20T10:00:00Z',
    },
    {
        id: 'team-2',
        name: 'Cloud Adoption',
        description: 'Cloud migration team',
        members: [],
        createdBy: 'admin-1',
        createdAt: '2024-03-01T08:00:00Z',
        updatedAt: '2024-03-01T08:00:00Z',
    },
];

const INITIAL_USERS = [
    { id: 'user-1', displayName: 'Alice Admin', email: 'alice@test.com', role: 'Assessment.Admin', status: 'active' },
    { id: 'user-2', displayName: 'Bob Contrib', email: 'bob@test.com', role: 'Assessment.Contributor', status: 'active' },
];

describe('admin-teams routes', () => {
    let router;
    let req, res, next;
    let mockTeamsData;
    let mockUsersData;
    let originalNodeEnv;
    let mockLogActivity;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        mockTeamsData = JSON.parse(JSON.stringify(INITIAL_TEAMS));
        mockUsersData = JSON.parse(JSON.stringify(INITIAL_USERS));

        jest.resetModules();

        // Mock fs
        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                readFileSync: jest.fn((filePath, encoding) => {
                    if (filePath.includes('teams.json')) {
                        return JSON.stringify(mockTeamsData);
                    }
                    if (filePath.includes('users.json')) {
                        return JSON.stringify(mockUsersData);
                    }
                    return actual.readFileSync(filePath, encoding);
                }),
                writeFileSync: jest.fn((filePath, data) => {
                    if (filePath.includes('teams.json')) {
                        mockTeamsData = JSON.parse(data);
                    }
                }),
                existsSync: jest.fn((filePath) => {
                    if (filePath.includes('teams.json')) return true;
                    if (filePath.includes('users.json')) return true;
                    return actual.existsSync(filePath);
                }),
            };
        });

        // Mock activity-logger
        mockLogActivity = jest.fn().mockResolvedValue(undefined);
        jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'activity-logger'), () => ({
            logActivity: mockLogActivity,
            getActivities: jest.fn().mockResolvedValue({ items: [], total: 0 }),
            ACTIONS: {
                TEAM_CREATE: 'TEAM_CREATE',
                TEAM_UPDATE: 'TEAM_UPDATE',
                TEAM_DELETE: 'TEAM_DELETE',
                TEAM_MEMBER_ADD: 'TEAM_MEMBER_ADD',
                TEAM_MEMBER_REMOVE: 'TEAM_MEMBER_REMOVE',
            },
        }), { virtual: true });

        // Mock logger
        jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'logger'), () => ({
            logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
            withReq: jest.fn((req, meta) => meta || {}),
        }), { virtual: true });

        router = require('../../../app/routes/admin-teams');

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
        const fullReq = { params: {}, body: {}, query: {}, user: { id: 'admin-1' }, ...reqOverrides };
        await handler(fullReq, res, next);
        return { status: res.statusCode, body: res.body };
    }

    // ── GET / — list all teams ──────────────────────────────────────────

    describe('GET / — list all teams', () => {
        it('should return all teams with member count', async () => {
            const result = await callRoute('get', '/');
            expect(res.json).toHaveBeenCalled();
            expect(result.body).toHaveLength(2);
            expect(result.body[0].name).toBe('Platform Engineering');
            expect(result.body[0].memberCount).toBe(1);
            expect(result.body[1].memberCount).toBe(0);
        });

        it('should not include full member arrays in list response', async () => {
            const result = await callRoute('get', '/');
            expect(result.body[0].members).toBeUndefined();
        });

        it('should return 500 on data read error', async () => {
            const fs = require('fs');
            fs.existsSync.mockReturnValue(true);
            fs.readFileSync.mockImplementation(() => { throw new Error('read error'); });

            const result = await callRoute('get', '/');
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toContain('Failed to list teams');
        });
    });

    // ── POST / — create team ────────────────────────────────────────────

    describe('POST / — create team', () => {
        it('should create a new team', async () => {
            const result = await callRoute('post', '/', {
                body: { name: 'New Team', description: 'A new team' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.name).toBe('New Team');
            expect(result.body.description).toBe('A new team');
            expect(result.body.members).toEqual([]);
            expect(result.body.id).toBeDefined();
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'TEAM_CREATE',
                expect.objectContaining({ teamName: 'New Team' }),
                expect.anything()
            );
        });

        it('should return 400 for missing name', async () => {
            const result = await callRoute('post', '/', { body: {} });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Team name is required');
        });

        it('should return 400 for empty name', async () => {
            const result = await callRoute('post', '/', { body: { name: '   ' } });
            expect(res.statusCode).toBe(400);
        });

        it('should trim whitespace from name', async () => {
            const result = await callRoute('post', '/', {
                body: { name: '  Trimmed Team  ' },
            });
            expect(result.body.name).toBe('Trimmed Team');
        });
    });

    // ── GET /:id — get team with members ────────────────────────────────

    describe('GET /:id — get team with members', () => {
        it('should return team with full member list', async () => {
            const result = await callRoute('get', '/:id', { params: { id: 'team-1' } });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.name).toBe('Platform Engineering');
            expect(result.body.members).toHaveLength(1);
            expect(result.body.members[0].userId).toBe('user-1');
        });

        it('should return 404 for non-existent team', async () => {
            const result = await callRoute('get', '/:id', { params: { id: 'team-999' } });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toContain('Team not found');
        });
    });

    // ── PUT /:id — update team ──────────────────────────────────────────

    describe('PUT /:id — update team', () => {
        it('should update team name', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'team-1' },
                body: { name: 'Updated Name' },
            });
            expect(result.body.name).toBe('Updated Name');
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'TEAM_UPDATE',
                expect.objectContaining({ teamId: 'team-1', teamName: 'Updated Name' }),
                expect.anything()
            );
        });

        it('should update team description only', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'team-1' },
                body: { description: 'New description' },
            });
            expect(result.body.name).toBe('Platform Engineering');
            expect(result.body.description).toBe('New description');
        });

        it('should return 400 for empty name', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'team-1' },
                body: { name: '' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Team name cannot be empty');
        });

        it('should return 404 for non-existent team', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'team-999' },
                body: { name: 'Test' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── DELETE /:id — delete team ───────────────────────────────────────

    describe('DELETE /:id — delete team', () => {
        it('should delete an existing team', async () => {
            const result = await callRoute('delete', '/:id', { params: { id: 'team-2' } });
            expect(result.body.success).toBe(true);
            expect(mockTeamsData).toHaveLength(1);
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'TEAM_DELETE',
                expect.objectContaining({ teamId: 'team-2', teamName: 'Cloud Adoption' }),
                expect.anything()
            );
        });

        it('should return 404 for non-existent team', async () => {
            const result = await callRoute('delete', '/:id', { params: { id: 'team-999' } });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── POST /:id/members — add member ──────────────────────────────────

    describe('POST /:id/members — add member', () => {
        it('should add a member to a team', async () => {
            const result = await callRoute('post', '/:id/members', {
                params: { id: 'team-2' },
                body: { userId: 'user-2' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.userId).toBe('user-2');
            expect(result.body.displayName).toBe('Bob Contrib');
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'TEAM_MEMBER_ADD',
                expect.objectContaining({ teamId: 'team-2', targetUserId: 'user-2' }),
                expect.anything()
            );
        });

        it('should return 400 for missing userId', async () => {
            const result = await callRoute('post', '/:id/members', {
                params: { id: 'team-1' },
                body: {},
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('userId is required');
        });

        it('should return 409 for duplicate member', async () => {
            const result = await callRoute('post', '/:id/members', {
                params: { id: 'team-1' },
                body: { userId: 'user-1' },
            });
            expect(res.statusCode).toBe(409);
            expect(result.body.error).toContain('already a member');
        });

        it('should return 404 for non-existent team', async () => {
            const result = await callRoute('post', '/:id/members', {
                params: { id: 'team-999' },
                body: { userId: 'user-1' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── DELETE /:id/members/:userId — remove member ─────────────────────

    describe('DELETE /:id/members/:userId — remove member', () => {
        it('should remove a member from a team', async () => {
            const result = await callRoute('delete', '/:id/members/:userId', {
                params: { id: 'team-1', userId: 'user-1' },
            });
            expect(result.body.success).toBe(true);
            expect(mockTeamsData[0].members).toHaveLength(0);
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'TEAM_MEMBER_REMOVE',
                expect.objectContaining({ teamId: 'team-1', targetUserId: 'user-1' }),
                expect.anything()
            );
        });

        it('should return 404 for non-existent member', async () => {
            const result = await callRoute('delete', '/:id/members/:userId', {
                params: { id: 'team-1', userId: 'user-999' },
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toContain('Member not found');
        });

        it('should return 404 for non-existent team', async () => {
            const result = await callRoute('delete', '/:id/members/:userId', {
                params: { id: 'team-999', userId: 'user-1' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── Authorization ───────────────────────────────────────────────────

    describe('Authorization — route registration', () => {
        it('should export an Express router', () => {
            expect(router).toBeDefined();
            expect(router.stack).toBeDefined();
            expect(Array.isArray(router.stack)).toBe(true);
        });

        it('should have all expected routes registered', () => {
            const routes = router.stack
                .filter(layer => layer.route)
                .map(layer => ({
                    method: Object.keys(layer.route.methods)[0],
                    path: layer.route.path,
                }));

            expect(routes).toContainEqual({ method: 'get', path: '/' });
            expect(routes).toContainEqual({ method: 'post', path: '/' });
            expect(routes).toContainEqual({ method: 'get', path: '/:id' });
            expect(routes).toContainEqual({ method: 'put', path: '/:id' });
            expect(routes).toContainEqual({ method: 'delete', path: '/:id' });
            expect(routes).toContainEqual({ method: 'post', path: '/:id/members' });
            expect(routes).toContainEqual({ method: 'delete', path: '/:id/members/:userId' });
        });
    });
});
