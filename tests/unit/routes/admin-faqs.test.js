/**
 * Tests for admin-faqs routes
 * Validates FAQ CRUD: list, create, update, delete, and bulk reorder.
 */

const path = require('path');

const INITIAL_FAQS = [
    { id: 'what-is-nextrung', q: 'What is NextRung?', a: 'A maturity assessment platform.', order: 0 },
    { id: 'how-to-start', q: 'How do I start?', a: 'Click New Assessment.', order: 1 },
];

describe('admin-faqs routes', () => {
    let router;
    let res, next;
    let mockFaqsData;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        mockFaqsData = JSON.parse(JSON.stringify(INITIAL_FAQS));

        jest.resetModules();

        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                readFileSync: jest.fn((filePath, encoding) => {
                    if (filePath.includes('faqs.json')) {
                        return JSON.stringify(mockFaqsData);
                    }
                    return actual.readFileSync(filePath, encoding);
                }),
                writeFileSync: jest.fn((filePath, data) => {
                    if (filePath.includes('faqs.json')) {
                        mockFaqsData = JSON.parse(data);
                    }
                }),
                existsSync: actual.existsSync,
            };
        });

        router = require('../../../app/routes/admin-faqs');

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
        const fullReq = { params: {}, body: {}, query: {}, ...reqOverrides };
        await handler(fullReq, res, next);
        return { status: res.statusCode, body: res.body };
    }

    // ── GET / — list FAQs ───────────────────────────────────────────────────

    describe('GET / — list all FAQs', () => {
        it('should return all FAQs sorted by order', async () => {
            const result = await callRoute('get', '/');
            expect(res.json).toHaveBeenCalled();
            expect(result.body).toHaveLength(2);
            expect(result.body[0].id).toBe('what-is-nextrung');
            expect(result.body[1].id).toBe('how-to-start');
        });

        it('should return empty array when no FAQs exist', async () => {
            mockFaqsData = [];
            jest.resetModules();
            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    readFileSync: jest.fn(() => JSON.stringify([])),
                    writeFileSync: jest.fn(),
                    existsSync: actual.existsSync,
                };
            });
            const freshRouter = require('../../../app/routes/admin-faqs');
            const handler = freshRouter.stack.find(l => l.route && l.route.path === '/' && l.route.methods.get);
            const freshRes = {
                status: jest.fn(function (code) { this.statusCode = code; return this; }),
                json: jest.fn(function (data) { this.body = data; return this; }),
                statusCode: 200,
                body: null,
            };
            await handler.route.stack[handler.route.stack.length - 1].handle({}, freshRes, jest.fn());
            expect(freshRes.body).toHaveLength(0);
        });
    });

    // ── POST / — create FAQ ─────────────────────────────────────────────────

    describe('POST / — create a new FAQ', () => {
        it('should create a new FAQ with auto-generated ID', async () => {
            const result = await callRoute('post', '/', {
                body: { q: 'New Question?', a: 'New answer.' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.q).toBe('New Question?');
            expect(result.body.a).toBe('New answer.');
            expect(result.body.order).toBe(2);
            expect(result.body.id).toBeDefined();
        });

        it('should create a FAQ with explicit ID', async () => {
            const result = await callRoute('post', '/', {
                body: { id: 'custom-id', q: 'Custom?', a: 'Yes.' },
            });
            expect(res.statusCode).toBe(201);
            expect(result.body.id).toBe('custom-id');
        });

        it('should return 400 when question is missing', async () => {
            const result = await callRoute('post', '/', {
                body: { a: 'Answer without question.' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('required');
        });

        it('should return 400 when answer is missing', async () => {
            const result = await callRoute('post', '/', {
                body: { q: 'Question without answer?' },
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('required');
        });

        it('should return 409 for duplicate FAQ ID', async () => {
            const result = await callRoute('post', '/', {
                body: { id: 'what-is-nextrung', q: 'Duplicate?', a: 'Yes.' },
            });
            expect(res.statusCode).toBe(409);
            expect(result.body.error).toContain('already exists');
        });
    });

    // ── PUT /:id — update FAQ ───────────────────────────────────────────────

    describe('PUT /:id — update a FAQ', () => {
        it('should update question text', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'what-is-nextrung' },
                body: { q: 'What is NextRung exactly?' },
            });
            expect(result.body.q).toBe('What is NextRung exactly?');
            expect(result.body.a).toBe('A maturity assessment platform.');
        });

        it('should update answer text', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'what-is-nextrung' },
                body: { a: 'Updated answer.' },
            });
            expect(result.body.a).toBe('Updated answer.');
        });

        it('should update order', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'what-is-nextrung' },
                body: { order: 5 },
            });
            expect(result.body.order).toBe(5);
        });

        it('should return 404 for non-existent FAQ', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'nonexistent' },
                body: { q: 'Test?' },
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toContain('FAQ not found');
        });
    });

    // ── DELETE /:id — delete FAQ ────────────────────────────────────────────

    describe('DELETE /:id — delete a FAQ', () => {
        it('should delete an existing FAQ', async () => {
            const result = await callRoute('delete', '/:id', {
                params: { id: 'what-is-nextrung' },
            });
            expect(result.body.success).toBe(true);
            expect(mockFaqsData).toHaveLength(1);
        });

        it('should return 404 for non-existent FAQ', async () => {
            const result = await callRoute('delete', '/:id', {
                params: { id: 'nonexistent' },
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toContain('FAQ not found');
        });
    });

    // ── PUT / — bulk reorder ────────────────────────────────────────────────

    describe('PUT / — bulk reorder FAQs', () => {
        it('should replace all FAQs with reordered list', async () => {
            const reordered = [
                { id: 'how-to-start', q: 'How do I start?', a: 'Click New Assessment.', order: 0 },
                { id: 'what-is-nextrung', q: 'What is NextRung?', a: 'A maturity assessment platform.', order: 1 },
            ];
            const result = await callRoute('put', '/', { body: { faqs: reordered } });
            expect(result.body).toHaveLength(2);
            expect(result.body[0].id).toBe('how-to-start');
        });

        it('should return 400 when faqs is not an array', async () => {
            const result = await callRoute('put', '/', { body: { faqs: 'not-array' } });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('faqs array required');
        });

        it('should return 400 when faqs is missing', async () => {
            const result = await callRoute('put', '/', { body: {} });
            expect(res.statusCode).toBe(400);
        });
    });
});
