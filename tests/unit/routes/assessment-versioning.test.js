/**
 * Tests for assessment type versioning lifecycle
 * Validates publish snapshots, version listing, rollback, and version retrieval
 * in the assessment-type-authoring routes.
 */

describe('assessment-type-authoring versioning', () => {
    let router;
    let res, next;
    let mockReadDocument, mockReplaceDocument, mockCreateDocument;
    let originalNodeEnv;

    const makeType = (overrides = {}) => ({
        id: 'test-type',
        title: 'Test Assessment',
        description: 'A test assessment type',
        icon: 'test-icon',
        isDefault: false,
        isActive: false,
        status: 'draft',
        version: 1,
        publishedVersion: 0,
        versionHistory: [],
        created: '2025-01-01T00:00:00.000Z',
        lastModified: '2025-01-01T00:00:00.000Z',
        creator: 'test-user',
        sections: [
            { key: 'sec_1', title: 'Section One', description: 'First section', questionKeys: ['sec_1_q1'] },
        ],
        schema: {
            version: 2,
            scoring: { type: 'rubric', scale: { min: 100, max: 400, divideBy: 1 }, labels: {} },
            values: {
                sec_1_q1: {
                    name: 'Question 1',
                    description: '',
                    level_100: { value: 100, description: 'L100' },
                    level_200: { value: 200, description: 'L200' },
                    level_300: { value: 300, description: 'L300' },
                    level_400: { value: 400, description: 'L400' },
                },
            },
        },
        ...overrides,
    });

    const makeReq = (overrides = {}) => ({
        params: {},
        body: {},
        query: {},
        user: { displayName: 'Test Admin', email: 'admin@test.com', roles: ['Platform.Admin'] },
        ...overrides,
    });

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';

        jest.resetModules();

        mockReadDocument = jest.fn();
        mockReplaceDocument = jest.fn().mockResolvedValue({});
        mockCreateDocument = jest.fn().mockResolvedValue({});

        jest.mock('../../../app/config/cosmos-connection-manager', () => {
            return jest.fn().mockImplementation(() => ({
                readDocument: mockReadDocument,
                replaceDocument: mockReplaceDocument,
                createDocument: mockCreateDocument,
                getClient: jest.fn().mockResolvedValue({}),
            }));
        });

        jest.mock('../../../app/middleware/authenticate', () =>
            jest.fn((req, res, next) => next())
        );

        jest.mock('../../../app/utility/logger', () => ({
            logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
            withReq: jest.fn((req, meta) => meta),
        }));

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
        if (!handler) throw new Error(`Route ${method.toUpperCase()} ${routePath} not found`);
        await handler(makeReq(reqOverrides), res, next);
        return { status: res.statusCode, body: res.body };
    }

    // ── Publish Tests ──────────────────────────────────────────────────────

    describe('POST /:id/publish', () => {
        test('should create a version snapshot when publishing', async () => {
            const type = makeType({ version: 3 });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            const result = await callRoute('post', '/:id/publish', {
                params: { id: 'test-type' },
                body: { changeNotes: 'Initial release' },
            });

            expect(result.status).toBe(200);
            expect(mockReplaceDocument).toHaveBeenCalledTimes(1);

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            expect(savedDoc.versionHistory).toHaveLength(1);

            const snapshot = savedDoc.versionHistory[0];
            expect(snapshot.version).toBe(3);
            expect(snapshot.publishedBy).toBe('Test Admin');
            expect(snapshot.changeNotes).toBe('Initial release');
            expect(snapshot.publishedAt).toBeDefined();
            expect(snapshot.snapshot).toBeDefined();
            expect(snapshot.snapshot.title).toBe('Test Assessment');
            expect(snapshot.snapshot.sections).toHaveLength(1);
            expect(snapshot.snapshot.schema).toBeDefined();
        });

        test('should set type as active and published after publishing', async () => {
            const type = makeType({ version: 2 });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            await callRoute('post', '/:id/publish', {
                params: { id: 'test-type' },
                body: {},
            });

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            expect(savedDoc.isActive).toBe(true);
            expect(savedDoc.status).toBe('active');
            expect(savedDoc.publishedVersion).toBe(2);
            expect(savedDoc.publishedAt).toBeDefined();
        });

        test('should accumulate multiple version snapshots', async () => {
            const existingSnapshot = {
                version: 1,
                publishedAt: '2025-01-01T00:00:00.000Z',
                publishedBy: 'admin',
                changeNotes: 'v1',
                snapshot: { title: 'Old Title', description: '', icon: '', sections: [], schema: {} },
            };
            const type = makeType({ version: 2, versionHistory: [existingSnapshot] });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            await callRoute('post', '/:id/publish', {
                params: { id: 'test-type' },
                body: { changeNotes: 'v2 release' },
            });

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            expect(savedDoc.versionHistory).toHaveLength(2);
            expect(savedDoc.versionHistory[0].version).toBe(1);
            expect(savedDoc.versionHistory[1].version).toBe(2);
        });

        test('should deep-clone sections and schema in snapshot', async () => {
            const type = makeType();
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            await callRoute('post', '/:id/publish', {
                params: { id: 'test-type' },
                body: {},
            });

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            const snapshot = savedDoc.versionHistory[0].snapshot;
            // Verify it's a deep clone — not the same reference
            expect(snapshot.sections).not.toBe(type.sections);
            expect(snapshot.schema).not.toBe(type.schema);
        });

        test('should return 404 for non-existent type', async () => {
            mockReadDocument.mockResolvedValue(null);

            const result = await callRoute('post', '/:id/publish', {
                params: { id: 'nonexistent' },
            });

            expect(result.status).toBe(404);
        });

        test('should use default change notes when none provided', async () => {
            const type = makeType({ version: 5 });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            await callRoute('post', '/:id/publish', {
                params: { id: 'test-type' },
                body: {},
            });

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            expect(savedDoc.versionHistory[0].changeNotes).toBe('Published version 5');
        });
    });

    // ── Version List Tests ─────────────────────────────────────────────────

    describe('GET /:id/versions', () => {
        test('should return all version metadata without snapshots', async () => {
            const type = makeType({
                version: 3,
                publishedVersion: 2,
                status: 'active',
                versionHistory: [
                    {
                        version: 1,
                        publishedAt: '2025-01-01T00:00:00.000Z',
                        publishedBy: 'admin',
                        changeNotes: 'v1',
                        snapshot: { title: 'Title v1', description: '', icon: '', sections: [], schema: {} },
                    },
                    {
                        version: 2,
                        publishedAt: '2025-02-01T00:00:00.000Z',
                        publishedBy: 'admin',
                        changeNotes: 'v2',
                        snapshot: { title: 'Title v2', description: '', icon: '', sections: [], schema: {} },
                    },
                ],
            });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            const result = await callRoute('get', '/:id/versions', {
                params: { id: 'test-type' },
            });

            expect(result.status).toBe(200);
            expect(result.body.versions).toHaveLength(2);
            expect(result.body.currentVersion).toBe(3);
            expect(result.body.publishedVersion).toBe(2);
            expect(result.body.status).toBe('active');
            // Snapshots should be stripped but hasSnapshot flag should be present
            expect(result.body.versions[0].snapshot).toBeUndefined();
            expect(result.body.versions[0].hasSnapshot).toBe(true);
            expect(result.body.versions[1].hasSnapshot).toBe(true);
        });

        test('should return empty versions for type with no history', async () => {
            const type = makeType();
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            const result = await callRoute('get', '/:id/versions', {
                params: { id: 'test-type' },
            });

            expect(result.status).toBe(200);
            expect(result.body.versions).toHaveLength(0);
            expect(result.body.currentVersion).toBe(1);
            expect(result.body.publishedVersion).toBe(0);
        });

        test('should return 404 for non-existent type', async () => {
            mockReadDocument.mockResolvedValue(null);

            const result = await callRoute('get', '/:id/versions', {
                params: { id: 'nonexistent' },
            });

            expect(result.status).toBe(404);
        });
    });

    // ── Get Specific Version Tests ─────────────────────────────────────────

    describe('GET /:id/versions/:version', () => {
        test('should return specific version with full snapshot', async () => {
            const type = makeType({
                versionHistory: [
                    {
                        version: 1,
                        publishedAt: '2025-01-01T00:00:00.000Z',
                        publishedBy: 'admin',
                        changeNotes: 'v1',
                        snapshot: {
                            title: 'Title v1',
                            description: 'Desc v1',
                            icon: 'icon-v1',
                            sections: [{ key: 's1', title: 'Sec 1' }],
                            schema: { version: 2, values: {} },
                        },
                    },
                ],
            });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            const result = await callRoute('get', '/:id/versions/:version', {
                params: { id: 'test-type', version: '1' },
            });

            expect(result.status).toBe(200);
            expect(result.body.version).toBe(1);
            expect(result.body.snapshot).toBeDefined();
            expect(result.body.snapshot.title).toBe('Title v1');
            expect(result.body.snapshot.sections).toHaveLength(1);
        });

        test('should return 404 for non-existent version number', async () => {
            const type = makeType({
                versionHistory: [
                    { version: 1, publishedAt: '2025-01-01', publishedBy: 'admin', changeNotes: '', snapshot: {} },
                ],
            });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            const result = await callRoute('get', '/:id/versions/:version', {
                params: { id: 'test-type', version: '99' },
            });

            expect(result.status).toBe(404);
            expect(result.body.error).toContain('99');
        });

        test('should return 400 for invalid version number', async () => {
            const type = makeType();
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            const result = await callRoute('get', '/:id/versions/:version', {
                params: { id: 'test-type', version: 'abc' },
            });

            expect(result.status).toBe(400);
        });
    });

    // ── Rollback Tests ─────────────────────────────────────────────────────

    describe('POST /:id/rollback/:version', () => {
        const typeWithHistory = () => makeType({
            version: 3,
            publishedVersion: 3,
            isActive: true,
            status: 'active',
            title: 'Current Title',
            sections: [{ key: 'new_sec', title: 'New Section', questionKeys: [] }],
            versionHistory: [
                {
                    version: 1,
                    publishedAt: '2025-01-01T00:00:00.000Z',
                    publishedBy: 'admin',
                    changeNotes: 'v1',
                    snapshot: {
                        title: 'Original Title',
                        description: 'Original desc',
                        icon: 'original-icon',
                        sections: [{ key: 'sec_1', title: 'Section One', questionKeys: ['sec_1_q1'] }],
                        schema: {
                            version: 2,
                            scoring: { type: 'rubric', scale: { min: 100, max: 400, divideBy: 1 }, labels: {} },
                            values: { sec_1_q1: { name: 'Q1', level_100: { value: 100, description: 'L100' } } },
                        },
                    },
                },
                {
                    version: 2,
                    publishedAt: '2025-02-01T00:00:00.000Z',
                    publishedBy: 'admin',
                    changeNotes: 'v2',
                    snapshot: {
                        title: 'V2 Title',
                        description: 'V2 desc',
                        icon: 'v2-icon',
                        sections: [{ key: 'sec_1', title: 'Section One Updated', questionKeys: ['sec_1_q1', 'sec_1_q2'] }],
                        schema: {
                            version: 2,
                            scoring: { type: 'rubric', scale: { min: 100, max: 400, divideBy: 1 }, labels: {} },
                            values: {
                                sec_1_q1: { name: 'Q1', level_100: { value: 100, description: 'L100' } },
                                sec_1_q2: { name: 'Q2', level_100: { value: 100, description: 'New' } },
                            },
                        },
                    },
                },
            ],
        });

        test('should restore snapshot content correctly', async () => {
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(typeWithHistory())));

            const result = await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: '1' },
            });

            expect(result.status).toBe(200);
            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            expect(savedDoc.title).toBe('Original Title');
            expect(savedDoc.description).toBe('Original desc');
            expect(savedDoc.sections).toHaveLength(1);
            expect(savedDoc.sections[0].key).toBe('sec_1');
            expect(savedDoc.schema.values.sec_1_q1).toBeDefined();
        });

        test('should increment version number after rollback', async () => {
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(typeWithHistory())));

            await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: '1' },
            });

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            expect(savedDoc.version).toBe(4); // was 3, now 4
        });

        test('should set status to draft and isActive to false after rollback', async () => {
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(typeWithHistory())));

            await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: '1' },
            });

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            expect(savedDoc.status).toBe('draft');
            expect(savedDoc.isActive).toBe(false);
        });

        test('should preserve all version history after rollback', async () => {
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(typeWithHistory())));

            await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: '1' },
            });

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            expect(savedDoc.versionHistory).toHaveLength(2);
            expect(savedDoc.versionHistory[0].version).toBe(1);
            expect(savedDoc.versionHistory[1].version).toBe(2);
        });

        test('should deep-clone snapshot data to avoid reference sharing', async () => {
            const originalType = typeWithHistory();
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(originalType)));

            await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: '1' },
            });

            const savedDoc = mockReplaceDocument.mock.calls[0][2];
            // Sections should be deep clones
            expect(savedDoc.sections).not.toBe(originalType.versionHistory[0].snapshot.sections);
        });

        test('should return 404 for non-existent version', async () => {
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(typeWithHistory())));

            const result = await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: '99' },
            });

            expect(result.status).toBe(404);
        });

        test('should return 400 for version without snapshot', async () => {
            const type = makeType({
                versionHistory: [
                    { version: 1, publishedAt: '2025-01-01', publishedBy: 'admin', changeNotes: '' },
                ],
            });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            const result = await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: '1' },
            });

            expect(result.status).toBe(400);
            expect(result.body.error).toContain('snapshot');
        });

        test('should return 400 for invalid version number', async () => {
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(makeType())));

            const result = await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: 'xyz' },
            });

            expect(result.status).toBe(400);
        });

        test('should return 404 for non-existent type', async () => {
            mockReadDocument.mockResolvedValue(null);

            const result = await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'nonexistent', version: '1' },
            });

            expect(result.status).toBe(404);
        });
    });

    // ── Full Lifecycle Tests ───────────────────────────────────────────────

    describe('full versioning lifecycle', () => {
        test('publish then list should show the new version', async () => {
            // Step 1: Publish
            const type = makeType({ version: 1 });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(type)));

            await callRoute('post', '/:id/publish', {
                params: { id: 'test-type' },
                body: { changeNotes: 'First publish' },
            });

            const publishedDoc = mockReplaceDocument.mock.calls[0][2];

            // Step 2: List versions using the published state
            res = {
                status: jest.fn(function (code) { this.statusCode = code; return this; }),
                json: jest.fn(function (data) { this.body = data; return this; }),
                statusCode: 200,
                body: null,
            };
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(publishedDoc)));

            const listResult = await callRoute('get', '/:id/versions', {
                params: { id: 'test-type' },
            });

            expect(listResult.body.versions).toHaveLength(1);
            expect(listResult.body.versions[0].version).toBe(1);
            expect(listResult.body.versions[0].changeNotes).toBe('First publish');
            expect(listResult.body.versions[0].hasSnapshot).toBe(true);
        });

        test('publish, edit, rollback, re-publish should maintain complete history', async () => {
            // Simulate: publish v1 → edit → rollback to v1 → publish again
            const typeV1 = makeType({ version: 1, title: 'V1 Title' });
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(typeV1)));

            // Publish v1
            await callRoute('post', '/:id/publish', {
                params: { id: 'test-type' },
                body: { changeNotes: 'v1' },
            });

            const afterPublish = mockReplaceDocument.mock.calls[0][2];
            expect(afterPublish.versionHistory).toHaveLength(1);
            expect(afterPublish.publishedVersion).toBe(1);
            expect(afterPublish.status).toBe('active');

            // Simulate edit (version becomes 2 with a new title)
            const editedType = {
                ...JSON.parse(JSON.stringify(afterPublish)),
                version: 2,
                title: 'V2 Title',
                status: 'draft',
            };

            // Rollback to v1
            res = {
                status: jest.fn(function (code) { this.statusCode = code; return this; }),
                json: jest.fn(function (data) { this.body = data; return this; }),
                statusCode: 200,
                body: null,
            };
            mockReadDocument.mockResolvedValue(JSON.parse(JSON.stringify(editedType)));

            await callRoute('post', '/:id/rollback/:version', {
                params: { id: 'test-type', version: '1' },
            });

            const afterRollback = mockReplaceDocument.mock.calls[1][2];
            expect(afterRollback.title).toBe('V1 Title');
            expect(afterRollback.version).toBe(3);
            expect(afterRollback.status).toBe('draft');
            expect(afterRollback.isActive).toBe(false);
            // History preserved
            expect(afterRollback.versionHistory).toHaveLength(1);
        });
    });
});
