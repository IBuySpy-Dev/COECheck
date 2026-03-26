/**
 * Tests for assessment-type-authoring routes
 * Validates CRUD, section/question management, publish validation, and version history.
 */

const path = require('path');

const INITIAL_TYPES = [
    {
        id: 'test-type',
        title: 'Test Assessment',
        description: 'A test assessment type',
        icon: '',
        isDefault: false,
        isActive: false,
        status: 'draft',
        version: 1,
        publishedVersion: 0,
        versionHistory: [],
        created: '2024-01-01T00:00:00Z',
        lastModified: '2024-01-01T00:00:00Z',
        creator: 'dev-user',
        sections: [
            {
                key: 'foundations',
                title: 'Foundations',
                description: 'Foundation skills',
                questionKeys: ['foundations_q1'],
            },
        ],
        schema: {
            version: 1,
            scoring: {
                scale: { min: 100, max: 400, divideBy: 1 },
                labels: { '100': 'L100', '200': 'L200', '300': 'L300', '400': 'L400' },
            },
            values: {
                foundations_q1: {
                    name: 'Question One',
                    description: '',
                    level_100: { value: 100, description: '', suggestedActions: [], resources: [] },
                    level_200: { value: 200, description: '', suggestedActions: [], resources: [] },
                    level_300: { value: 300, description: '', suggestedActions: [], resources: [] },
                    level_400: { value: 400, description: '', suggestedActions: [], resources: [] },
                },
            },
        },
    },
    {
        id: 'empty-type',
        title: 'Empty Type',
        description: 'Type with no sections',
        icon: '',
        isDefault: false,
        isActive: false,
        status: 'draft',
        version: 1,
        publishedVersion: 0,
        versionHistory: [],
        created: '2024-02-01T00:00:00Z',
        lastModified: '2024-02-01T00:00:00Z',
        creator: 'dev-user',
        sections: [],
        schema: { version: 1, scoring: { scale: { min: 100, max: 400, divideBy: 1 }, labels: {} }, values: {} },
    },
    {
        id: 'versioned-type',
        title: 'Versioned Type',
        description: 'Has version history',
        icon: '',
        isDefault: false,
        isActive: true,
        status: 'active',
        version: 3,
        publishedVersion: 2,
        versionHistory: [
            {
                version: 1,
                publishedAt: '2024-01-15T00:00:00Z',
                publishedBy: 'admin',
                changeNotes: 'Initial release',
                snapshot: {
                    title: 'Versioned Type v1',
                    description: 'Version 1',
                    icon: '',
                    sections: [{ key: 'sec1', title: 'Section 1', questionKeys: ['sec1_q1'] }],
                    schema: { version: 1, scoring: { scale: { min: 100, max: 400, divideBy: 1 }, labels: {} }, values: { sec1_q1: { name: 'Q1' } } },
                },
            },
            {
                version: 2,
                publishedAt: '2024-02-15T00:00:00Z',
                publishedBy: 'admin',
                changeNotes: 'Updated questions',
                snapshot: {
                    title: 'Versioned Type v2',
                    description: 'Version 2',
                    icon: '',
                    sections: [{ key: 'sec1', title: 'Section 1', questionKeys: ['sec1_q1', 'sec1_q2'] }],
                    schema: { version: 1, scoring: { scale: { min: 100, max: 400, divideBy: 1 }, labels: {} }, values: { sec1_q1: { name: 'Q1' }, sec1_q2: { name: 'Q2' } } },
                },
            },
        ],
        created: '2024-01-01T00:00:00Z',
        lastModified: '2024-02-15T00:00:00Z',
        creator: 'admin',
        sections: [{ key: 'sec1', title: 'Section 1', description: '', questionKeys: ['sec1_q1', 'sec1_q2'] }],
        schema: { version: 1, scoring: { scale: { min: 100, max: 400, divideBy: 1 }, labels: {} }, values: { sec1_q1: { name: 'Q1' }, sec1_q2: { name: 'Q2' } } },
    },
];

describe('assessment-type-authoring routes', () => {
    let router;
    let res, next;
    let mockTypesData;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        mockTypesData = JSON.parse(JSON.stringify(INITIAL_TYPES));

        jest.resetModules();

        // Mock fs
        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                readFileSync: jest.fn((filePath, encoding) => {
                    if (filePath.includes('assessment-types.json')) {
                        return JSON.stringify(mockTypesData);
                    }
                    return actual.readFileSync(filePath, encoding);
                }),
                writeFileSync: jest.fn((filePath, data) => {
                    if (filePath.includes('assessment-types.json')) {
                        mockTypesData = JSON.parse(data);
                    }
                }),
                existsSync: jest.fn((filePath) => {
                    if (filePath.includes('assessment-types.json')) return true;
                    return false;
                }),
            };
        });

        // Mock logger
        jest.mock(path.join(__dirname, '..', '..', '..', 'app', 'utility', 'logger'), () => ({
            logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
            withReq: jest.fn((req, meta) => meta || {}),
        }), { virtual: true });

        router = require('../../../app/routes/assessment-type-authoring');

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
        const fullReq = { params: {}, body: {}, query: {}, user: { id: 'admin-1', displayName: 'Admin User' }, ...reqOverrides };
        await handler(fullReq, res, next);
        return { status: res.statusCode, body: res.body };
    }

    // ── Route registration ──────────────────────────────────────────────

    describe('route registration', () => {
        it('should register all 14 endpoints', () => {
            const routes = router.stack
                .filter(l => l.route)
                .map(l => `${Object.keys(l.route.methods)[0].toUpperCase()} ${l.route.path}`);
            expect(routes).toContain('POST /');
            expect(routes).toContain('PUT /:id');
            expect(routes).toContain('DELETE /:id');
            expect(routes).toContain('POST /:id/publish');
            expect(routes).toContain('GET /:id/draft');
            expect(routes).toContain('POST /:id/sections');
            expect(routes).toContain('PUT /:id/sections/:sectionId');
            expect(routes).toContain('DELETE /:id/sections/:sectionId');
            expect(routes).toContain('POST /:id/sections/:sectionId/questions');
            expect(routes).toContain('PUT /:id/sections/:sectionId/questions/:qId');
            expect(routes).toContain('DELETE /:id/sections/:sectionId/questions/:qId');
            expect(routes).toContain('GET /:id/versions');
            expect(routes).toContain('GET /:id/versions/:version');
            expect(routes).toContain('POST /:id/rollback/:version');
        });
    });

    // ── POST / — Create assessment type ─────────────────────────────────

    describe('POST / — create assessment type', () => {
        it('should create a new type with valid data', async () => {
            const result = await callRoute('post', '/', {
                body: { title: 'New Assessment', description: 'A new one' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.title).toBe('New Assessment');
            expect(result.body.id).toBe('new-assessment');
            expect(result.body.status).toBe('draft');
            expect(result.body.version).toBe(1);
        });

        it('should return 400 for missing title', async () => {
            const result = await callRoute('post', '/', { body: {} });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Title is required');
        });

        it('should return 400 for empty title', async () => {
            const result = await callRoute('post', '/', { body: { title: '   ' } });
            expect(res.statusCode).toBe(400);
        });

        it('should return 400 for non-URL-safe key', async () => {
            const result = await callRoute('post', '/', {
                body: { title: 'Test', id: 'INVALID KEY!!!' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('URL-safe');
        });

        it('should return 409 for duplicate id', async () => {
            const result = await callRoute('post', '/', {
                body: { title: 'Test Type' },
            });
            expect(res.statusCode).toBe(409);
            expect(result.body.error).toContain('already exists');
        });

        it('should accept a valid custom key', async () => {
            const result = await callRoute('post', '/', {
                body: { title: 'Custom Key Type', id: 'custom-key-123' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.id).toBe('custom-key-123');
        });
    });

    // ── PUT /:id — Update assessment type ───────────────────────────────

    describe('PUT /:id — update assessment type', () => {
        it('should update an existing type', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'test-type' },
                body: { title: 'Updated Title', description: 'Updated desc' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.title).toBe('Updated Title');
            expect(result.body.version).toBe(2);
            expect(result.body.status).toBe('draft');
        });

        it('should return 404 for non-existent type', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'nonexistent' },
                body: { title: 'Anything' },
            });
            expect(res.statusCode).toBe(404);
        });

        it('should return 400 for empty title', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'test-type' },
                body: { title: '' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Title cannot be empty');
        });

        it('should return 400 for whitespace-only title', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'test-type' },
                body: { title: '   ' },
            });
            expect(res.statusCode).toBe(400);
        });
    });

    // ── DELETE /:id — Soft delete ───────────────────────────────────────

    describe('DELETE /:id — soft delete', () => {
        it('should soft-delete an existing type', async () => {
            const result = await callRoute('delete', '/:id', {
                params: { id: 'test-type' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.message).toContain('deleted');
            // Verify it was marked deleted in data
            const deleted = mockTypesData.find(t => t.id === 'test-type');
            expect(deleted.deleted).toBe(true);
            expect(deleted.isActive).toBe(false);
        });

        it('should return 404 for non-existent type', async () => {
            const result = await callRoute('delete', '/:id', {
                params: { id: 'nonexistent' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── POST /:id/sections — Add section ────────────────────────────────

    describe('POST /:id/sections — add section', () => {
        it('should add a section with valid title', async () => {
            const result = await callRoute('post', '/:id/sections', {
                params: { id: 'test-type' },
                body: { title: 'New Section', description: 'Section desc' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.title).toBe('New Section');
            expect(result.body.key).toBe('new_section');
            expect(result.body.questionKeys).toEqual([]);
        });

        it('should return 400 for missing section title', async () => {
            const result = await callRoute('post', '/:id/sections', {
                params: { id: 'test-type' },
                body: {},
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('title is required');
        });

        it('should return 404 for non-existent type', async () => {
            const result = await callRoute('post', '/:id/sections', {
                params: { id: 'nonexistent' },
                body: { title: 'Section' },
            });
            expect(res.statusCode).toBe(404);
        });

        it('should return 409 for duplicate section key', async () => {
            const result = await callRoute('post', '/:id/sections', {
                params: { id: 'test-type' },
                body: { title: 'Foundations' },
            });
            expect(res.statusCode).toBe(409);
            expect(result.body.error).toContain('already exists');
        });
    });

    // ── POST /:id/sections/:sectionId/questions — Add question ──────────

    describe('POST /:id/sections/:sectionId/questions — add question', () => {
        it('should add a question with valid name', async () => {
            const result = await callRoute('post', '/:id/sections/:sectionId/questions', {
                params: { id: 'test-type', sectionId: 'foundations' },
                body: { name: 'New Question' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.name).toBe('New Question');
            expect(result.body.key).toBe('new_question');
        });

        it('should return 400 for missing question name', async () => {
            const result = await callRoute('post', '/:id/sections/:sectionId/questions', {
                params: { id: 'test-type', sectionId: 'foundations' },
                body: {},
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('name is required');
        });

        it('should return 404 for non-existent section', async () => {
            const result = await callRoute('post', '/:id/sections/:sectionId/questions', {
                params: { id: 'test-type', sectionId: 'nonexistent' },
                body: { name: 'Q' },
            });
            expect(res.statusCode).toBe(404);
        });

        it('should return 409 for duplicate question key', async () => {
            const result = await callRoute('post', '/:id/sections/:sectionId/questions', {
                params: { id: 'test-type', sectionId: 'foundations' },
                body: { name: 'Q', key: 'foundations_q1' },
            });
            expect(res.statusCode).toBe(409);
        });
    });

    // ── POST /:id/publish — Publish validation ──────────────────────────

    describe('POST /:id/publish — publish validation', () => {
        it('should publish a type with sections and questions', async () => {
            const result = await callRoute('post', '/:id/publish', {
                params: { id: 'test-type' },
                body: { changeNotes: 'Initial publish' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.status).toBe('active');
            expect(result.body.isActive).toBe(true);
            expect(result.body.versionHistory).toHaveLength(1);
            expect(result.body.versionHistory[0].changeNotes).toBe('Initial publish');
        });

        it('should reject publishing a type with no sections', async () => {
            const result = await callRoute('post', '/:id/publish', {
                params: { id: 'empty-type' },
                body: {},
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('at least 1 section');
        });

        it('should reject publishing a type with sections but no questions', async () => {
            // Add a section with no questions to empty-type
            mockTypesData.find(t => t.id === 'empty-type').sections = [
                { key: 'sec1', title: 'Section 1', questionKeys: [] },
            ];
            const result = await callRoute('post', '/:id/publish', {
                params: { id: 'empty-type' },
                body: {},
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('at least 1 question');
        });

        it('should return 404 for non-existent type', async () => {
            const result = await callRoute('post', '/:id/publish', {
                params: { id: 'nonexistent' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── GET /:id/versions — Version history ─────────────────────────────

    describe('GET /:id/versions — version history', () => {
        it('should return version history metadata', async () => {
            const result = await callRoute('get', '/:id/versions', {
                params: { id: 'versioned-type' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.versions).toHaveLength(2);
            expect(result.body.currentVersion).toBe(3);
            expect(result.body.publishedVersion).toBe(2);
            // Snapshots should be stripped from list
            expect(result.body.versions[0].snapshot).toBeUndefined();
            expect(result.body.versions[0].hasSnapshot).toBe(true);
        });

        it('should return 404 for non-existent type', async () => {
            const result = await callRoute('get', '/:id/versions', {
                params: { id: 'nonexistent' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── GET /:id/versions/:version — Get specific version ───────────────

    describe('GET /:id/versions/:version — specific version', () => {
        it('should return a specific version snapshot', async () => {
            const result = await callRoute('get', '/:id/versions/:version', {
                params: { id: 'versioned-type', version: '1' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.version).toBe(1);
            expect(result.body.snapshot).toBeDefined();
            expect(result.body.snapshot.title).toBe('Versioned Type v1');
        });

        it('should return 400 for non-numeric version', async () => {
            const result = await callRoute('get', '/:id/versions/:version', {
                params: { id: 'versioned-type', version: 'abc' },
            });
            expect(res.statusCode).toBe(400);
        });

        it('should return 404 for non-existent version', async () => {
            const result = await callRoute('get', '/:id/versions/:version', {
                params: { id: 'versioned-type', version: '99' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── POST /:id/rollback/:version — Rollback ─────────────────────────

    describe('POST /:id/rollback/:version — rollback', () => {
        it('should rollback to a previous version', async () => {
            const result = await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'versioned-type', version: '1' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.title).toBe('Versioned Type v1');
            expect(result.body.version).toBe(4); // was 3, now 3+1
            expect(result.body.status).toBe('draft');
        });

        it('should return 400 for non-numeric version', async () => {
            const result = await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'versioned-type', version: 'abc' },
            });
            expect(res.statusCode).toBe(400);
        });

        it('should return 404 for non-existent version', async () => {
            const result = await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'versioned-type', version: '99' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── PUT/DELETE section and question operations ───────────────────────

    describe('PUT /:id/sections/:sectionId — update section', () => {
        it('should update a section', async () => {
            const result = await callRoute('put', '/:id/sections/:sectionId', {
                params: { id: 'test-type', sectionId: 'foundations' },
                body: { title: 'Updated Foundations', description: 'Updated desc' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.title).toBe('Updated Foundations');
            expect(result.body.key).toBe('foundations'); // key preserved
        });

        it('should return 404 for non-existent section', async () => {
            const result = await callRoute('put', '/:id/sections/:sectionId', {
                params: { id: 'test-type', sectionId: 'nonexistent' },
                body: { title: 'X' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    describe('DELETE /:id/sections/:sectionId — remove section', () => {
        it('should remove a section and its questions from schema', async () => {
            const result = await callRoute('delete', '/:id/sections/:sectionId', {
                params: { id: 'test-type', sectionId: 'foundations' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.message).toContain('removed');
            // Verify section was removed
            const type = mockTypesData.find(t => t.id === 'test-type');
            expect(type.sections).toHaveLength(0);
            // Verify question was removed from schema
            expect(type.schema.values.foundations_q1).toBeUndefined();
        });
    });

    describe('PUT /:id/sections/:sectionId/questions/:qId — update question', () => {
        it('should update a question', async () => {
            const result = await callRoute('put', '/:id/sections/:sectionId/questions/:qId', {
                params: { id: 'test-type', sectionId: 'foundations', qId: 'foundations_q1' },
                body: { name: 'Updated Question', description: 'New desc' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.name).toBe('Updated Question');
            expect(result.body.description).toBe('New desc');
        });

        it('should return 404 for non-existent question', async () => {
            const result = await callRoute('put', '/:id/sections/:sectionId/questions/:qId', {
                params: { id: 'test-type', sectionId: 'foundations', qId: 'nonexistent' },
                body: { name: 'X' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    describe('DELETE /:id/sections/:sectionId/questions/:qId — remove question', () => {
        it('should remove a question', async () => {
            const result = await callRoute('delete', '/:id/sections/:sectionId/questions/:qId', {
                params: { id: 'test-type', sectionId: 'foundations', qId: 'foundations_q1' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.message).toContain('removed');
            // Verify question removed from schema and section
            const type = mockTypesData.find(t => t.id === 'test-type');
            expect(type.schema.values.foundations_q1).toBeUndefined();
            expect(type.sections[0].questionKeys).not.toContain('foundations_q1');
        });

        it('should return 404 for non-existent question', async () => {
            const result = await callRoute('delete', '/:id/sections/:sectionId/questions/:qId', {
                params: { id: 'test-type', sectionId: 'foundations', qId: 'nonexistent' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── GET /:id/draft — Get draft ──────────────────────────────────────

    describe('GET /:id/draft — get draft', () => {
        it('should return the draft with schema', async () => {
            const result = await callRoute('get', '/:id/draft', {
                params: { id: 'test-type' },
            });
            expect(res.statusCode).toBe(200);
            expect(result.body.title).toBe('Test Assessment');
            expect(result.body.schema).toBeDefined();
            expect(result.body.sections).toHaveLength(1);
        });

        it('should return 404 for non-existent type', async () => {
            const result = await callRoute('get', '/:id/draft', {
                params: { id: 'nonexistent' },
            });
            expect(res.statusCode).toBe(404);
        });
    });

    // ── Error handling ──────────────────────────────────────────────────

    describe('error handling', () => {
        it('should return 500 on write error for create', async () => {
            const fs = require('fs');
            fs.writeFileSync.mockImplementation(() => { throw new Error('disk error'); });

            const result = await callRoute('post', '/', {
                body: { title: 'Crash Type' },
            });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toContain('Failed to create');
        });
    });
});
