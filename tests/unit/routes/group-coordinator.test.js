/**
 * Tests for group-coordinator routes
 * Validates assessment group CRUD, member invitations, metrics, and activity logging.
 */

const path = require('path');

const INITIAL_GROUPS = [
    {
        id: 'agrp-001',
        name: 'Q1 Cloud Readiness Cohort',
        description: 'Engineering teams completing the cloud readiness assessment for Q1 2025',
        assessmentTypeKey: 'coecheck',
        dueDate: '2025-03-31T23:59:59Z',
        members: [
            {
                userId: 'user-1', displayName: 'Alice Admin', email: 'alice@test.com',
                invitedAt: '2025-01-10T09:00:00Z', status: 'completed',
                assessmentId: 'assess-101', completedAt: '2025-02-15T14:30:00Z', score: 78,
            },
            {
                userId: 'user-2', displayName: 'Bob Contrib', email: 'bob@test.com',
                invitedAt: '2025-01-10T09:00:00Z', status: 'in_progress',
                assessmentId: 'assess-102', completedAt: null, score: null,
            },
            {
                userId: 'user-3', displayName: 'Carol Reader', email: 'carol@test.com',
                invitedAt: '2025-01-15T10:00:00Z', status: 'invited',
                assessmentId: null, completedAt: null, score: null,
            },
        ],
        createdBy: 'admin-1',
        createdAt: '2025-01-10T09:00:00Z',
        updatedAt: '2025-02-15T14:30:00Z',
    },
    {
        id: 'agrp-002',
        name: 'DevOps Skills Wave 2',
        description: 'GitHub skills assessment for platform engineers',
        assessmentTypeKey: 'ghskills',
        dueDate: null,
        members: [
            {
                userId: 'user-4', displayName: 'Dan Engineer', email: 'dan@test.com',
                invitedAt: '2025-04-01T08:00:00Z', status: 'completed',
                assessmentId: 'assess-201', completedAt: '2025-05-10T11:00:00Z', score: 92,
            },
            {
                userId: 'user-5', displayName: 'Eve Ops', email: 'eve@test.com',
                invitedAt: '2025-04-01T08:00:00Z', status: 'completed',
                assessmentId: 'assess-202', completedAt: '2025-05-12T16:45:00Z', score: 65,
            },
        ],
        createdBy: 'admin-1',
        createdAt: '2025-04-01T08:00:00Z',
        updatedAt: '2025-05-12T16:45:00Z',
    },
];

describe('group-coordinator routes', () => {
    let router;
    let req, res, next;
    let mockGroupsData;
    let originalNodeEnv;
    let mockLogActivity;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        mockGroupsData = JSON.parse(JSON.stringify(INITIAL_GROUPS));

        jest.resetModules();

        // Mock fs
        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                readFileSync: jest.fn((filePath, encoding) => {
                    if (filePath.includes('assessment-groups.json')) {
                        return JSON.stringify(mockGroupsData);
                    }
                    return actual.readFileSync(filePath, encoding);
                }),
                writeFileSync: jest.fn((filePath, data) => {
                    if (filePath.includes('assessment-groups.json')) {
                        mockGroupsData = JSON.parse(data);
                    }
                }),
                existsSync: jest.fn((filePath) => {
                    if (filePath.includes('assessment-groups.json')) return true;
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
                GROUP_CREATE: 'GROUP_CREATE',
                GROUP_DELETE: 'GROUP_DELETE',
                GROUP_INVITE: 'GROUP_INVITE',
                GROUP_REMOVE_MEMBER: 'GROUP_REMOVE_MEMBER',
            },
        }), { virtual: true });

        // Mock logger
        jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'logger'), () => ({
            logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
            withReq: jest.fn((req, meta) => meta || {}),
        }), { virtual: true });

        router = require('../../../app/routes/group-coordinator');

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

    // ── GET / — list all groups ─────────────────────────────────────────

    describe('GET / — list all assessment groups', () => {
        it('should return all groups with metrics summary', async () => {
            const result = await callRoute('get', '/');
            expect(res.json).toHaveBeenCalled();
            expect(result.body).toHaveLength(2);
            expect(result.body[0].name).toBe('Q1 Cloud Readiness Cohort');
            expect(result.body[0].memberCount).toBe(3);
            expect(result.body[0].metrics).toBeDefined();
            expect(result.body[0].metrics.completionRate).toBe(33);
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
            expect(result.body.error).toContain('Failed to list assessment groups');
        });
    });

    // ── POST / — create group ───────────────────────────────────────────

    describe('POST / — create assessment group', () => {
        it('should create a new group', async () => {
            const result = await callRoute('post', '/', {
                body: { name: 'New Cohort', description: 'Test cohort', assessmentTypeKey: 'ghskills' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.name).toBe('New Cohort');
            expect(result.body.assessmentTypeKey).toBe('ghskills');
            expect(result.body.members).toEqual([]);
            expect(result.body.id).toBeDefined();
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'GROUP_CREATE',
                expect.objectContaining({ groupName: 'New Cohort', assessmentTypeKey: 'ghskills' }),
                expect.anything()
            );
        });

        it('should return 400 for missing name', async () => {
            const result = await callRoute('post', '/', {
                body: { assessmentTypeKey: 'coecheck' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 400 for missing assessmentTypeKey', async () => {
            const result = await callRoute('post', '/', {
                body: { name: 'Test Group' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 400 for empty name', async () => {
            const result = await callRoute('post', '/', {
                body: { name: '   ', assessmentTypeKey: 'coecheck' },
            });
            expect(res.statusCode).toBe(400);
        });

        it('should trim whitespace from name and description', async () => {
            const result = await callRoute('post', '/', {
                body: { name: '  Trimmed Group  ', description: '  desc  ', assessmentTypeKey: 'coecheck' },
            });
            expect(result.body.name).toBe('Trimmed Group');
            expect(result.body.description).toBe('desc');
        });

        it('should accept optional dueDate', async () => {
            const result = await callRoute('post', '/', {
                body: { name: 'Deadline Group', assessmentTypeKey: 'coecheck', dueDate: '2025-12-31T23:59:59Z' },
            });
            expect(result.body.dueDate).toBe('2025-12-31T23:59:59.000Z');
        });
    });

    // ── GET /:id — get group with members ───────────────────────────────

    describe('GET /:id — get group with members and metrics', () => {
        it('should return group with full member list and metrics', async () => {
            const result = await callRoute('get', '/:id', { params: { id: 'agrp-001' } });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.name).toBe('Q1 Cloud Readiness Cohort');
            expect(result.body.members).toHaveLength(3);
            expect(result.body.metrics).toBeDefined();
            expect(result.body.metrics.totalMembers).toBe(3);
        });

        it('should return 404 for non-existent group', async () => {
            const result = await callRoute('get', '/:id', { params: { id: 'agrp-999' } });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toContain('Assessment group not found');
        });
    });

    // ── PUT /:id — update group ─────────────────────────────────────────

    describe('PUT /:id — update group', () => {
        it('should update group name', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'agrp-001' },
                body: { name: 'Updated Cohort' },
            });
            expect(result.body.name).toBe('Updated Cohort');
        });

        it('should update group description only', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'agrp-001' },
                body: { description: 'New description' },
            });
            expect(result.body.name).toBe('Q1 Cloud Readiness Cohort');
            expect(result.body.description).toBe('New description');
        });

        it('should update dueDate', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'agrp-002' },
                body: { dueDate: '2026-01-01T00:00:00Z' },
            });
            expect(result.body.dueDate).toBe('2026-01-01T00:00:00.000Z');
        });

        it('should return 400 for empty name', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'agrp-001' },
                body: { name: '' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 404 for non-existent group', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'agrp-999' },
                body: { name: 'Test' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── DELETE /:id — delete group ──────────────────────────────────────

    describe('DELETE /:id — delete group', () => {
        it('should delete an existing group', async () => {
            const result = await callRoute('delete', '/:id', { params: { id: 'agrp-002' } });
            expect(result.body.success).toBe(true);
            expect(mockGroupsData).toHaveLength(1);
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'GROUP_DELETE',
                expect.objectContaining({ groupId: 'agrp-002', groupName: 'DevOps Skills Wave 2' }),
                expect.anything()
            );
        });

        it('should return 404 for non-existent group', async () => {
            const result = await callRoute('delete', '/:id', { params: { id: 'agrp-999' } });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── POST /:id/invite — invite members ───────────────────────────────

    describe('POST /:id/invite — invite members', () => {
        it('should invite new members by email', async () => {
            const result = await callRoute('post', '/:id/invite', {
                params: { id: 'agrp-002' },
                body: { emails: ['newuser@test.com', 'another@test.com'] },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.added).toHaveLength(2);
            expect(result.body.added[0].email).toBe('newuser@test.com');
            expect(result.body.added[0].status).toBe('invited');
            expect(result.body.skipped).toHaveLength(0);
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'GROUP_INVITE',
                expect.objectContaining({
                    groupId: 'agrp-002',
                    addedCount: 2,
                    skippedCount: 0,
                }),
                expect.anything()
            );
        });

        it('should skip already-existing members', async () => {
            const result = await callRoute('post', '/:id/invite', {
                params: { id: 'agrp-001' },
                body: { emails: ['alice@test.com', 'newuser@test.com'] },
            });
            expect(result.body.added).toHaveLength(1);
            expect(result.body.skipped).toHaveLength(1);
            expect(result.body.skipped).toContain('alice@test.com');
        });

        it('should return 400 for missing emails', async () => {
            const result = await callRoute('post', '/:id/invite', {
                params: { id: 'agrp-001' },
                body: {},
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 400 for empty emails array', async () => {
            const result = await callRoute('post', '/:id/invite', {
                params: { id: 'agrp-001' },
                body: { emails: [] },
            });
            expect(res.statusCode).toBe(400);
        });

        it('should return 400 for all-empty email strings', async () => {
            const result = await callRoute('post', '/:id/invite', {
                params: { id: 'agrp-001' },
                body: { emails: ['', '  '] },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 404 for non-existent group', async () => {
            const result = await callRoute('post', '/:id/invite', {
                params: { id: 'agrp-999' },
                body: { emails: ['user@test.com'] },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── DELETE /:id/members/:userId — remove member ─────────────────────

    describe('DELETE /:id/members/:userId — remove member', () => {
        it('should remove a member from a group', async () => {
            const result = await callRoute('delete', '/:id/members/:userId', {
                params: { id: 'agrp-001', userId: 'user-3' },
            });
            expect(result.body.success).toBe(true);
            expect(mockGroupsData[0].members).toHaveLength(2);
            expect(mockLogActivity).toHaveBeenCalledWith(
                'admin-1', 'GROUP_REMOVE_MEMBER',
                expect.objectContaining({ groupId: 'agrp-001', targetUserId: 'user-3' }),
                expect.anything()
            );
        });

        it('should return 404 for non-existent member', async () => {
            const result = await callRoute('delete', '/:id/members/:userId', {
                params: { id: 'agrp-001', userId: 'user-999' },
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toContain('Member not found');
        });

        it('should return 404 for non-existent group', async () => {
            const result = await callRoute('delete', '/:id/members/:userId', {
                params: { id: 'agrp-999', userId: 'user-1' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── GET /:id/metrics — aggregate metrics ────────────────────────────

    describe('GET /:id/metrics — aggregate metrics', () => {
        it('should return correct metrics for group with mixed statuses', async () => {
            const result = await callRoute('get', '/:id/metrics', { params: { id: 'agrp-001' } });
            expect(result.body.totalMembers).toBe(3);
            expect(result.body.completedCount).toBe(1);
            expect(result.body.inProgressCount).toBe(1);
            expect(result.body.invitedCount).toBe(1);
            expect(result.body.completionRate).toBe(33);
            expect(result.body.averageScore).toBe(78);
            expect(result.body.scoreDistribution.high).toBe(1);
        });

        it('should return correct metrics for group with all completed', async () => {
            const result = await callRoute('get', '/:id/metrics', { params: { id: 'agrp-002' } });
            expect(result.body.totalMembers).toBe(2);
            expect(result.body.completedCount).toBe(2);
            expect(result.body.completionRate).toBe(100);
            expect(result.body.averageScore).toBe(79);
            expect(result.body.scoreDistribution.excellent).toBe(1);
            expect(result.body.scoreDistribution.medium).toBe(1);
        });

        it('should return 404 for non-existent group', async () => {
            const result = await callRoute('get', '/:id/metrics', { params: { id: 'agrp-999' } });
            expect(res.statusCode).toBe(404);
        });

        it('should handle empty group metrics', async () => {
            // Add an empty group
            mockGroupsData.push({
                id: 'agrp-empty', name: 'Empty', description: '',
                assessmentTypeKey: 'coecheck', dueDate: null,
                members: [], createdBy: 'admin-1',
                createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z',
            });

            // Re-require the module to pick up new data
            jest.resetModules();

            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    readFileSync: jest.fn(() => JSON.stringify(mockGroupsData)),
                    writeFileSync: jest.fn(),
                    existsSync: jest.fn(() => true),
                };
            });
            jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'activity-logger'), () => ({
                logActivity: jest.fn().mockResolvedValue(undefined),
                getActivities: jest.fn().mockResolvedValue({ items: [], total: 0 }),
                ACTIONS: { GROUP_CREATE: 'GROUP_CREATE', GROUP_DELETE: 'GROUP_DELETE', GROUP_INVITE: 'GROUP_INVITE', GROUP_REMOVE_MEMBER: 'GROUP_REMOVE_MEMBER' },
            }), { virtual: true });
            jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'logger'), () => ({
                logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
                withReq: jest.fn((req, meta) => meta || {}),
            }), { virtual: true });

            const freshRouter = require('../../../app/routes/group-coordinator');
            const handler = freshRouter.stack
                .filter(l => l.route && l.route.path === '/:id/metrics' && l.route.methods.get)
                .map(l => l.route.stack.map(s => s.handle))
                .flat()
                .pop();

            const freshRes = {
                status: jest.fn(function (code) { this.statusCode = code; return this; }),
                json: jest.fn(function (data) { this.body = data; return this; }),
                statusCode: 200, body: null,
            };

            await handler({ params: { id: 'agrp-empty' }, body: {}, query: {}, user: { id: 'admin-1' } }, freshRes, jest.fn());
            expect(freshRes.body.totalMembers).toBe(0);
            expect(freshRes.body.completionRate).toBe(0);
            expect(freshRes.body.averageScore).toBeNull();
        });
    });

    // ── Route registration ──────────────────────────────────────────────

    describe('Route registration', () => {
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
            expect(routes).toContainEqual({ method: 'post', path: '/:id/invite' });
            expect(routes).toContainEqual({ method: 'delete', path: '/:id/members/:userId' });
            expect(routes).toContainEqual({ method: 'get', path: '/:id/metrics' });
        });
    });
});
