/**
 * Tests for schema routes
 * Validates schema retrieval from Cosmos DB and local filesystem.
 */

// Q-promise-like helpers for mocking the DocDB client
function qResolve(value) {
    return {
        then: function (fn) {
            try {
                const result = fn(value);
                if (result && typeof result.then === 'function') return result;
                return qResolve(result);
            } catch (e) {
                return qReject(e);
            }
        },
        fail: function () { return this; }
    };
}

function qReject(error) {
    return {
        then: function () { return this; },
        fail: function (fn) { fn(error); return this; }
    };
}

const SAMPLE_SCHEMA = {
    id: 'schema-1',
    version: 2,
    title: 'COE Assessment Schema',
    sections: [
        { key: 'readiness', title: 'Readiness', questions: [] }
    ]
};

describe('schema routes', () => {
    let router;
    let res, next;
    let mockClient;
    let mockFs;

    beforeEach(() => {
        jest.resetModules();

        mockClient = {
            queryDocuments: jest.fn(() => ({
                toArrayAsync: jest.fn(() => qResolve({ feed: [{ ...SAMPLE_SCHEMA }] }))
            }))
        };

        jest.mock('../../../app/config/data', () => ({
            docDbClient: jest.fn(() => mockClient),
            db: 'testdb'
        }));

        jest.mock('../../../app/middleware/authenticate', () =>
            jest.fn((req, res, next) => next())
        );

        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                existsSync: jest.fn(() => true),
                readFileSync: jest.fn(() => '{}')
            };
        });

        router = require('../../../app/routes/schema');
        mockFs = require('fs');

        // Configure fs mocks with test data after module load
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readFileSync.mockReturnValue(JSON.stringify(SAMPLE_SCHEMA));

        res = {
            status: jest.fn(function (code) { this.statusCode = code; return this; }),
            json: jest.fn(function (data) { this.body = data; return this; }),
            statusCode: 200,
            body: null
        };
        next = jest.fn();
    });

    afterEach(() => {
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
        const fullReq = { params: {}, body: {}, query: {}, ...reqOverrides };
        await handler(fullReq, res, next);
        return { status: res.statusCode, body: res.body };
    }

    // ─── GET / ───────────────────────────────────────────────
    describe('GET / — get latest schema', () => {
        it('should return the latest schema from Cosmos DB', async () => {
            const result = await callRoute('get', '/');
            expect(res.json).toHaveBeenCalled();
            expect(result.body.version).toBe(2);
            expect(result.body.title).toBe('COE Assessment Schema');
        });

        it('should query with TOP 1 ordered by version DESC', async () => {
            await callRoute('get', '/');
            const querySpec = mockClient.queryDocuments.mock.calls[0][1];
            expect(querySpec.query).toContain('TOP 1');
            expect(querySpec.query).toContain('ORDER BY c.version DESC');
        });

        it('should query the Schema collection', async () => {
            await callRoute('get', '/');
            const collLink = mockClient.queryDocuments.mock.calls[0][0];
            expect(collLink).toContain('/colls/Schema');
        });
    });

    // ─── GET /:assessmentType ────────────────────────────────
    describe('GET /:assessmentType — get schema by assessment type', () => {
        it('should return schema from local file', async () => {
            const result = await callRoute('get', '/:assessmentType', {
                params: { assessmentType: 'coecheck' }
            });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.version).toBe(2);
        });

        it('should check for type-specific schema path first', async () => {
            await callRoute('get', '/:assessmentType', {
                params: { assessmentType: 'custom-type' }
            });
            const firstExistsCall = mockFs.existsSync.mock.calls[0][0];
            expect(firstExistsCall).toContain('custom-type');
            expect(firstExistsCall).toContain('schema.json');
        });

        it.each(['../private', '..\\private', '%2e%2e%2fprivate'])('should reject unsafe assessment type %s', async (assessmentType) => {
            const result = await callRoute('get', '/:assessmentType', {
                params: { assessmentType }
            });

            expect(result.status).toBe(400);
            expect(result.body.error).toBe('Invalid assessment type');
            expect(mockFs.existsSync).not.toHaveBeenCalled();
        });

        it('should fall back to coecheck schema when type not found', async () => {
            let callCount = 0;
            mockFs.existsSync.mockImplementation(() => {
                callCount++;
                if (callCount === 1) return false;
                return true;
            });

            const result = await callRoute('get', '/:assessmentType', {
                params: { assessmentType: 'unknown-type' }
            });
            expect(res.json).toHaveBeenCalled();
            expect(callCount).toBe(2);
            const fallbackPath = mockFs.existsSync.mock.calls[1][0];
            expect(fallbackPath).toContain('coecheck');
        });

        it('should return 404 when no schema exists', async () => {
            mockFs.existsSync.mockReturnValue(false);
            const result = await callRoute('get', '/:assessmentType', {
                params: { assessmentType: 'nonexistent' }
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toContain('Schema not found');
        });

        it('should return 500 on file read error', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readFileSync.mockImplementation(() => {
                throw new Error('File read error');
            });
            const result = await callRoute('get', '/:assessmentType', {
                params: { assessmentType: 'coecheck' }
            });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toContain('Error reading schema');
        });

        it('should return 500 on JSON parse error', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readFileSync.mockReturnValue('not valid json');
            const result = await callRoute('get', '/:assessmentType', {
                params: { assessmentType: 'coecheck' }
            });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toContain('Error reading schema');
        });
    });
});
