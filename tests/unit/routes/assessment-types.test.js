/**
 * Tests for assessment-types routes
 * Validates CRUD operations for assessment type management via Cosmos DB.
 */

const SAMPLE_TYPES = [
    {
        id: 'type-uuid-1',
        typeKey: 'coecheck',
        name: 'COE Readiness',
        description: 'COE readiness assessment',
        category: 'general',
        status: 'active',
        version: '1.0.0',
        isLatestVersion: true,
        isDefault: true,
        createdBy: 'admin@test.com',
        createdDate: '2025-01-01T00:00:00.000Z'
    },
    {
        id: 'type-uuid-2',
        typeKey: 'devops',
        name: 'DevOps Maturity',
        description: 'DevOps maturity assessment',
        category: 'technical',
        status: 'draft',
        version: '1.0.0',
        isLatestVersion: true,
        isDefault: false,
        createdBy: 'admin@test.com',
        createdDate: '2025-01-01T00:00:00.000Z'
    }
];

describe('assessment-types routes', () => {
    let router;
    let res, next;
    let mockQueryDocuments, mockCreateDocument, mockUpdateDocument, mockReadDocument;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';

        jest.resetModules();

        mockQueryDocuments = jest.fn().mockResolvedValue(JSON.parse(JSON.stringify(SAMPLE_TYPES)));
        mockCreateDocument = jest.fn().mockResolvedValue({});
        mockUpdateDocument = jest.fn().mockResolvedValue({});
        mockReadDocument = jest.fn().mockResolvedValue(null);

        jest.mock('../../../app/config/cosmos-connection-manager', () => {
            return jest.fn().mockImplementation(() => ({
                queryDocuments: mockQueryDocuments,
                createDocument: mockCreateDocument,
                updateDocument: mockUpdateDocument,
                readDocument: mockReadDocument,
                getClient: jest.fn().mockResolvedValue({})
            }));
        });

        jest.mock('../../../app/middleware/authenticate', () =>
            jest.fn((req, res, next) => next())
        );

        jest.mock('uuid', () => ({
            v4: jest.fn(() => 'mock-uuid-123')
        }), { virtual: true });

        jest.mock('../../../app/utility/logger', () => ({
            logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
            withReq: jest.fn((req, meta) => meta)
        }));

        router = require('../../../app/routes/assessment-types');

        res = {
            status: jest.fn(function (code) { this.statusCode = code; return this; }),
            json: jest.fn(function (data) { this.body = data; return this; }),
            setHeader: jest.fn(),
            statusCode: 200,
            body: null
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
        if (!handler) throw new Error(`Route ${method.toUpperCase()} ${routePath} not found`);
        const fullReq = {
            params: {},
            body: {},
            query: {},
            user: {
                displayName: 'Test Admin',
                emails: [{ value: 'admin@test.com' }],
                roles: ['admin']
            },
            ...reqOverrides
        };
        await handler(fullReq, res, next);
        return { status: res.statusCode, body: res.body };
    }

    // ─── GET / ───────────────────────────────────────────────
    describe('GET / — list assessment types', () => {
        it('should return all assessment types', async () => {
            const result = await callRoute('get', '/');
            expect(res.json).toHaveBeenCalled();
            expect(result.body).toHaveLength(2);
            expect(result.body[0].typeKey).toBe('coecheck');
            expect(result.body[1].typeKey).toBe('devops');
        });

        it('should pass status filter to Cosmos query', async () => {
            await callRoute('get', '/', { query: { status: 'active' } });
            const querySpec = mockQueryDocuments.mock.calls[0][1];
            expect(querySpec.query).toContain('@status');
            expect(querySpec.parameters).toContainEqual({ name: '@status', value: 'active' });
        });

        it('should pass category filter to Cosmos query', async () => {
            await callRoute('get', '/', { query: { category: 'technical' } });
            const querySpec = mockQueryDocuments.mock.calls[0][1];
            expect(querySpec.query).toContain('@category');
            expect(querySpec.parameters).toContainEqual({ name: '@category', value: 'technical' });
        });

        it('should fall back to filesystem catalog on database error (#673)', async () => {
            mockQueryDocuments.mockRejectedValue(new Error('DB error'));
            const result = await callRoute('get', '/');
            expect(res.statusCode).toBe(200);
            expect(Array.isArray(result.body)).toBe(true);
            expect(result.body.length).toBeGreaterThan(0);
            expect(res.setHeader).toHaveBeenCalledWith('X-NextRung-AssessmentTypes-Degraded', '1');
        });
    });

    // ─── GET /:typeKey ───────────────────────────────────────
    describe('GET /:typeKey — get specific assessment type', () => {
        it('should return the assessment type', async () => {
            mockQueryDocuments.mockResolvedValue([SAMPLE_TYPES[0]]);
            const result = await callRoute('get', '/:typeKey', {
                params: { typeKey: 'coecheck' }
            });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.typeKey).toBe('coecheck');
            expect(result.body.name).toBe('COE Readiness');
        });

        it('should query by typeKey with isLatestVersion', async () => {
            mockQueryDocuments.mockResolvedValue([SAMPLE_TYPES[0]]);
            await callRoute('get', '/:typeKey', {
                params: { typeKey: 'coecheck' },
                query: {}
            });
            const querySpec = mockQueryDocuments.mock.calls[0][1];
            expect(querySpec.query).toContain('c.typeKey = @typeKey');
            expect(querySpec.query).toContain('c.isLatestVersion = true');
        });

        it('should query by version when specified', async () => {
            mockQueryDocuments.mockResolvedValue([SAMPLE_TYPES[0]]);
            await callRoute('get', '/:typeKey', {
                params: { typeKey: 'coecheck' },
                query: { version: '1.0.0' }
            });
            const querySpec = mockQueryDocuments.mock.calls[0][1];
            expect(querySpec.query).toContain('c.version = @version');
            expect(querySpec.parameters).toContainEqual({ name: '@version', value: '1.0.0' });
        });

        it('should return 404 when type not found', async () => {
            mockQueryDocuments.mockResolvedValue([]);
            const result = await callRoute('get', '/:typeKey', {
                params: { typeKey: 'nonexistent' }
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toBe('Assessment type not found');
        });

        it('should return 500 on database error', async () => {
            mockQueryDocuments.mockRejectedValue(new Error('DB error'));
            const result = await callRoute('get', '/:typeKey', {
                params: { typeKey: 'coecheck' }
            });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toBe('Failed to fetch assessment type');
        });
    });

    // ─── POST / ──────────────────────────────────────────────
    describe('POST / — create assessment type', () => {
        it('should create and return assessment type with version', async () => {
            mockQueryDocuments.mockResolvedValue([]);
            const newType = {
                typeKey: 'newtype',
                name: 'New Type',
                description: 'A new assessment type'
            };
            const result = await callRoute('post', '/', { body: newType });
            expect(res.statusCode).toBe(201);
            expect(result.body.assessmentType).toBeDefined();
            expect(result.body.version).toBeDefined();
            expect(mockCreateDocument).toHaveBeenCalledTimes(2);
        });

        it('should set default metadata on new type', async () => {
            mockQueryDocuments.mockResolvedValue([]);
            const newType = {
                typeKey: 'newtype',
                name: 'New Type',
                description: 'A new assessment type'
            };
            await callRoute('post', '/', { body: newType });
            const typeDoc = mockCreateDocument.mock.calls[0][1];
            expect(typeDoc.category).toBe('general');
            expect(typeDoc.status).toBe('draft');
            expect(typeDoc.version).toBe('1.0.0');
            expect(typeDoc.isLatestVersion).toBe(true);
            expect(typeDoc.metadata).toBeDefined();
            expect(typeDoc.settings).toBeDefined();
        });

        it('should return 400 when required fields are missing', async () => {
            const result = await callRoute('post', '/', {
                body: { typeKey: 'test' }
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('required');
        });

        it('should return 400 when typeKey is missing', async () => {
            const result = await callRoute('post', '/', {
                body: { name: 'Test', description: 'Test desc' }
            });
            expect(res.statusCode).toBe(400);
        });

        it('should return 409 when type already exists', async () => {
            mockQueryDocuments.mockResolvedValue([SAMPLE_TYPES[0]]);
            const result = await callRoute('post', '/', {
                body: { typeKey: 'coecheck', name: 'Duplicate', description: 'Dup' }
            });
            expect(res.statusCode).toBe(409);
            expect(result.body.error).toContain('already exists');
        });

        it('should return 500 on database error', async () => {
            mockQueryDocuments.mockResolvedValue([]);
            mockCreateDocument.mockRejectedValue(new Error('DB error'));
            const result = await callRoute('post', '/', {
                body: { typeKey: 'test', name: 'Test', description: 'Test desc' }
            });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toBe('Failed to create assessment type');
        });
    });

    // ─── PUT /:typeKey ───────────────────────────────────────
    describe('PUT /:typeKey — update assessment type', () => {
        it('should update and return assessment type', async () => {
            mockQueryDocuments.mockResolvedValue([{ ...SAMPLE_TYPES[0] }]);
            const result = await callRoute('put', '/:typeKey', {
                params: { typeKey: 'coecheck' },
                body: { name: 'Updated Name' }
            });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.message).toBe('Assessment type updated successfully');
            expect(mockUpdateDocument).toHaveBeenCalled();
        });

        it('should set lastModifiedBy and lastModifiedDate', async () => {
            mockQueryDocuments.mockResolvedValue([{ ...SAMPLE_TYPES[0] }]);
            await callRoute('put', '/:typeKey', {
                params: { typeKey: 'coecheck' },
                body: { name: 'Updated' }
            });
            const updateCall = mockUpdateDocument.mock.calls[0];
            const updatedDoc = updateCall[2];
            expect(updatedDoc.lastModifiedBy).toBe('admin@test.com');
            expect(updatedDoc.lastModifiedDate).toBeDefined();
        });

        it('should not allow changing critical fields', async () => {
            mockQueryDocuments.mockResolvedValue([{ ...SAMPLE_TYPES[0] }]);
            await callRoute('put', '/:typeKey', {
                params: { typeKey: 'coecheck' },
                body: { id: 'hack-id', typeKey: 'hack-key', createdBy: 'hacker', createdDate: '2000-01-01' }
            });
            const updateCall = mockUpdateDocument.mock.calls[0];
            const updatedDoc = updateCall[2];
            // Critical fields should be deleted before update
            expect(updatedDoc).not.toHaveProperty('id');
            expect(updatedDoc).not.toHaveProperty('typeKey');
            expect(updatedDoc).not.toHaveProperty('createdBy');
            expect(updatedDoc).not.toHaveProperty('createdDate');
        });

        it('should return 404 when type not found', async () => {
            mockQueryDocuments.mockResolvedValue([]);
            const result = await callRoute('put', '/:typeKey', {
                params: { typeKey: 'nonexistent' },
                body: { name: 'Updated' }
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toBe('Assessment type not found');
        });

        it('should return 500 on database error', async () => {
            mockQueryDocuments.mockResolvedValue([{ ...SAMPLE_TYPES[0] }]);
            mockUpdateDocument.mockRejectedValue(new Error('DB error'));
            const result = await callRoute('put', '/:typeKey', {
                params: { typeKey: 'coecheck' },
                body: { name: 'Updated' }
            });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toBe('Failed to update assessment type');
        });
    });
});
