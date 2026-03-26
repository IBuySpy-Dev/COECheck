/**
 * Tests for assessment-types export/import routes
 * Validates export returns full type definition, import creates draft, and validation rejects malformed data.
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
        createdDate: '2025-01-01T00:00:00.000Z',
        sections: [
            { key: 'readiness', title: 'Readiness', description: 'Technical readiness' }
        ],
        metadata: { estimatedDuration: 30, tags: ['coe'] },
        settings: { showScores: true }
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
        createdDate: '2025-01-01T00:00:00.000Z',
        sections: []
    }
];

const SAMPLE_VERSIONS = [
    {
        id: 'ver-uuid-1',
        typeKey: 'coecheck',
        version: '1.0.0',
        isLatest: true,
        schemaVersion: 1,
        schemaDefinition: { fields: [] }
    }
];

describe('assessment-types export/import routes', () => {
    let router;
    let res, next;
    let mockQueryDocuments, mockCreateDocument, mockUpdateDocument, mockReadDocument;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';

        jest.resetModules();

        mockQueryDocuments = jest.fn().mockResolvedValue([]);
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

    // ─── GET /:typeKey/export ────────────────────────────────
    describe('GET /:typeKey/export — export assessment type', () => {
        it('should return export envelope with assessment type data', async () => {
            mockQueryDocuments
                .mockResolvedValueOnce([SAMPLE_TYPES[0]])   // type query
                .mockResolvedValueOnce(SAMPLE_VERSIONS);     // versions query
            const result = await callRoute('get', '/:typeKey/export', {
                params: { typeKey: 'coecheck' }
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.exportVersion).toBe(1);
            expect(result.body.exportedAt).toBeDefined();
            expect(result.body.assessmentType).toBeDefined();
            expect(result.body.assessmentType.typeKey).toBe('coecheck');
        });

        it('should include version history in export', async () => {
            mockQueryDocuments
                .mockResolvedValueOnce([SAMPLE_TYPES[0]])
                .mockResolvedValueOnce(SAMPLE_VERSIONS);
            const result = await callRoute('get', '/:typeKey/export', {
                params: { typeKey: 'coecheck' }
            });
            expect(result.body.versions).toBeDefined();
            expect(result.body.versions).toHaveLength(1);
            expect(result.body.versions[0].typeKey).toBe('coecheck');
        });

        it('should include sections and metadata in export', async () => {
            mockQueryDocuments
                .mockResolvedValueOnce([SAMPLE_TYPES[0]])
                .mockResolvedValueOnce(SAMPLE_VERSIONS);
            const result = await callRoute('get', '/:typeKey/export', {
                params: { typeKey: 'coecheck' }
            });
            const exported = result.body.assessmentType;
            expect(exported.sections).toHaveLength(1);
            expect(exported.sections[0].title).toBe('Readiness');
            expect(exported.metadata).toBeDefined();
            expect(exported.settings).toBeDefined();
        });

        it('should return 404 when type not found', async () => {
            mockQueryDocuments.mockResolvedValue([]);
            const result = await callRoute('get', '/:typeKey/export', {
                params: { typeKey: 'nonexistent' }
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toBe('Assessment type not found');
        });

        it('should return 500 on database error', async () => {
            mockQueryDocuments.mockRejectedValue(new Error('DB error'));
            const result = await callRoute('get', '/:typeKey/export', {
                params: { typeKey: 'coecheck' }
            });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toBe('Failed to export assessment type');
        });
    });

    // ─── POST /import ────────────────────────────────────────
    describe('POST /import — import assessment type', () => {
        it('should create a new draft assessment type from import', async () => {
            const importData = {
                assessmentType: {
                    name: 'Imported Type',
                    description: 'An imported assessment',
                    category: 'imported',
                    sections: [{ title: 'Section 1', key: 's1' }]
                }
            };
            const result = await callRoute('post', '/import', { body: importData });
            expect(res.statusCode).toBe(201);
            expect(result.body.message).toContain('imported');
            expect(result.body.assessmentType).toBeDefined();
            expect(result.body.assessmentType.status).toBe('draft');
            expect(mockCreateDocument).toHaveBeenCalledTimes(2);
        });

        it('should generate a unique typeKey for imported type', async () => {
            const importData = {
                assessmentType: {
                    name: 'Imported Type',
                    description: 'An imported assessment'
                }
            };
            await callRoute('post', '/import', { body: importData });
            const typeDoc = mockCreateDocument.mock.calls[0][1];
            expect(typeDoc.typeKey).toContain('imported-');
        });

        it('should accept a flat type object (no envelope)', async () => {
            const importData = {
                name: 'Flat Import',
                description: 'Imported without envelope wrapper'
            };
            const result = await callRoute('post', '/import', { body: importData });
            expect(res.statusCode).toBe(201);
            expect(result.body.assessmentType.name).toBe('Flat Import');
        });

        it('should accept title instead of name', async () => {
            const importData = {
                title: 'Title-based Import',
                description: 'Uses title field'
            };
            const result = await callRoute('post', '/import', { body: importData });
            expect(res.statusCode).toBe(201);
            expect(result.body.assessmentType.name).toBe('Title-based Import');
        });

        it('should set importedFrom to source typeKey', async () => {
            const importData = {
                assessmentType: {
                    typeKey: 'original-key',
                    name: 'Imported',
                    description: 'Has source key'
                }
            };
            await callRoute('post', '/import', { body: importData });
            const typeDoc = mockCreateDocument.mock.calls[0][1];
            expect(typeDoc.importedFrom).toBe('original-key');
        });

        it('should preserve sections from imported data', async () => {
            const importData = {
                assessmentType: {
                    name: 'With Sections',
                    description: 'Has sections',
                    sections: [
                        { title: 'S1', key: 's1', description: 'First' },
                        { title: 'S2', key: 's2', description: 'Second' }
                    ]
                }
            };
            await callRoute('post', '/import', { body: importData });
            const typeDoc = mockCreateDocument.mock.calls[0][1];
            expect(typeDoc.sections).toHaveLength(2);
            expect(typeDoc.sections[0].title).toBe('S1');
        });

        it('should reject import with missing name and title', async () => {
            const importData = {
                assessmentType: {
                    description: 'No name'
                }
            };
            const result = await callRoute('post', '/import', { body: importData });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('name or title');
        });

        it('should reject import with missing description', async () => {
            const importData = {
                assessmentType: {
                    name: 'No Description'
                }
            };
            const result = await callRoute('post', '/import', { body: importData });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('description');
        });

        it('should reject import with non-array sections', async () => {
            const importData = {
                assessmentType: {
                    name: 'Bad Sections',
                    description: 'Sections is not an array',
                    sections: 'not-an-array'
                }
            };
            const result = await callRoute('post', '/import', { body: importData });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Sections must be an array');
        });

        it('should reject import with invalid section entries', async () => {
            const importData = {
                assessmentType: {
                    name: 'Bad Section Entry',
                    description: 'A section without title/name/key',
                    sections: [{ description: 'no title' }]
                }
            };
            const result = await callRoute('post', '/import', { body: importData });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Section at index 0');
        });

        it('should return 500 on database error during import', async () => {
            mockCreateDocument.mockRejectedValue(new Error('DB error'));
            const importData = {
                name: 'Will Fail',
                description: 'DB will error'
            };
            const result = await callRoute('post', '/import', { body: importData });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toBe('Failed to import assessment type');
        });

        it('should create version document alongside type document', async () => {
            const importData = {
                name: 'Version Test',
                description: 'Should create version doc'
            };
            await callRoute('post', '/import', { body: importData });
            expect(mockCreateDocument).toHaveBeenCalledTimes(2);
            const versionDoc = mockCreateDocument.mock.calls[1][1];
            expect(versionDoc.version).toBe('1.0.0');
            expect(versionDoc.isLatest).toBe(true);
            expect(versionDoc.changeLog[0].changes).toContain('Imported from external definition');
        });
    });
});
