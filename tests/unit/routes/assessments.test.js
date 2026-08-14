/**
 * Tests for assessments routes
 * Validates CRUD operations, status updates, and response saving.
 */

// Q-promise-like helpers for mocking the DocDB client.
// Always preserve .fail after .then — including when the fulfillment handler
// returns a native Promise/thenable (async callbacks). See #668.
function qResolve(value) {
    return {
        then: function (fn) {
            try {
                const result = fn(value);
                if (result && typeof result.then === 'function') {
                    return qFromThenable(result);
                }
                return qResolve(result);
            } catch (e) {
                return qReject(e);
            }
        },
        fail: function () { return this; }
    };
}

function qFromThenable(thenable) {
    const p = Promise.resolve(thenable);
    const api = {
        then: function (fn) {
            return qFromThenable(p.then(fn));
        },
        fail: function (fn) {
            p.catch(fn);
            return api;
        }
    };
    return api;
}

function qReject(error) {
    return {
        then: function () { return this; },
        fail: function (fn) { fn(error); return this; }
    };
}

const SAMPLE_ASSESSMENT = {
    id: 'assess-1',
    title: 'Test Assessment',
    status: 'draft',
    deleted: false,
    category: 'general',
    author: { userName: 'test@test.com', name: 'Test User', upn: 'test@test.com' },
    sections: {
        readiness: { title: 'Readiness', scores: { q1: 3, q2: 4 } }
    },
    created: '2025-01-01T00:00:00.000Z'
};

const SAMPLE_ASSESSMENTS = [
    { ...SAMPLE_ASSESSMENT },
    { id: 'assess-2', title: 'Test Assessment 2', status: 'completed', deleted: false, category: 'technical' }
];

describe('assessments routes', () => {
    let router;
    let res, next;
    let mockClient;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';

        jest.resetModules();

        mockClient = {
            queryDocuments: jest.fn((collLink) => {
                // Return empty for assessment type lookups, sample data for assessments
                if (collLink && collLink.includes('AssessmentTypes')) {
                    return {
                        toArrayAsync: jest.fn(() => qResolve({ feed: [] }))
                    };
                }
                return {
                    toArrayAsync: jest.fn(() => qResolve({ feed: JSON.parse(JSON.stringify(SAMPLE_ASSESSMENTS)) }))
                };
            }),
            readDocumentAsync: jest.fn(() =>
                qResolve({ resource: JSON.parse(JSON.stringify(SAMPLE_ASSESSMENT)) })
            ),
            createDocumentAsync: jest.fn((_, doc) =>
                qResolve({ resource: { ...doc, id: doc.id || 'new-id' } })
            ),
            upsertDocumentAsync: jest.fn((_, doc) =>
                qResolve({ resource: { ...doc } })
            )
        };

        jest.mock('../../../app/config/data', () => ({
            docDbClient: jest.fn(() => mockClient),
            db: 'testdb'
        }));

        jest.mock('../../../app/middleware/authenticate', () =>
            jest.fn((req, res, next) => next())
        );

        jest.mock('../../../app/middleware/rate-limiter', () => ({
            apiLimiter: jest.fn((req, res, next) => next()),
            authLimiter: jest.fn((req, res, next) => next()),
        }));

        jest.mock('../../../app/middleware/require-meter', () => {
            const passthrough = () => (req, res, next) => next();
            const mw = passthrough;
            mw.requireMeter = passthrough;
            mw.consumeMeterMiddleware = passthrough;
            mw.tenantFromReq = () => 'test-tenant';
            mw.principalFromReq = () => 'test-principal';
            return mw;
        });

        jest.mock('../../../app/services/usage-meter-service', () => ({
            recordUsageEvent: jest.fn(async () => ({ ok: true })),
            consumeMeter: jest.fn(async () => ({ ok: true, decision: { allowed: true } })),
            checkQuota: jest.fn(async () => ({ allowed: true })),
        }));

        // Mock system-config to return allowEditCompleted: false (default locked behavior)
        jest.mock('../../../app/utility/system-config', () => ({
            checkEditLock: jest.fn(async (doc, assessmentTypeConfig) => {
                if (doc.status !== 'completed' && doc.status !== 'submitted') return null;
                if (doc.unlockedForEdit === true) return null;
                // Per-type override
                const typeOverride = assessmentTypeConfig?.allowEditAfterCompletion;
                if (typeOverride === true) return null;
                if (typeOverride === false) return 'Completed assessments cannot be edited. An admin must unlock this assessment first.';
                return 'Completed assessments cannot be edited. An admin must unlock this assessment first.';
            }),
            getSystemConfig: jest.fn(async () => ({
                assessment: { allowEditCompleted: false }
            })),
        }));

        router = require('../../../app/routes/assessments');

        res = {
            status: jest.fn(function (code) { this.statusCode = code; return this; }),
            json: jest.fn(function (data) { this.body = data; return this; }),
            send: jest.fn(function (data) { this.body = data; return this; }),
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
        if (!handlers.length) throw new Error(`Route ${method.toUpperCase()} ${routePath} not found`);
        const fullReq = {
            params: {},
            body: {},
            query: {},
            user: {
                displayName: 'Test User',
                _json: { upn: 'test@test.com', oid: 'test-oid', roles: ['Assessment.Admin'] },
                emails: [{ value: 'test@test.com' }],
                roles: ['Assessment.Admin']
            },
            ...reqOverrides
        };

        const invoke = async (index) => {
            if (index >= handlers.length) {
                return;
            }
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

    // ─── GET / ───────────────────────────────────────────────
    describe('GET / — list assessments', () => {
        it('should return all assessments', async () => {
            const result = await callRoute('get', '/');
            expect(res.json).toHaveBeenCalled();
            expect(result.body).toHaveLength(2);
            expect(result.body[0].id).toBe('assess-1');
        });

        it('should pass status filter to query', async () => {
            await callRoute('get', '/', { query: { status: 'draft' } });
            const querySpec = mockClient.queryDocuments.mock.calls[0][1];
            expect(querySpec.query).toContain("r.status='draft'");
        });

        it('should pass category filter to query', async () => {
            await callRoute('get', '/', { query: { category: 'general' } });
            const querySpec = mockClient.queryDocuments.mock.calls[0][1];
            expect(querySpec.query).toContain("r.category='general'");
        });

        it('should combine status and category filters', async () => {
            await callRoute('get', '/', { query: { status: 'draft', category: 'general' } });
            const querySpec = mockClient.queryDocuments.mock.calls[0][1];
            expect(querySpec.query).toContain("r.status='draft'");
            expect(querySpec.query).toContain("r.category='general'");
        });

        it('should degrade to empty list on query failure (#676)', async () => {
            mockClient.queryDocuments.mockReturnValue({
                toArrayAsync: jest.fn(() => qReject(Object.assign(new Error('Forbidden'), { code: 403 }))),
            });
            const result = await callRoute('get', '/');
            expect(res.statusCode).toBe(200);
            expect(result.body).toEqual([]);
            expect(res.setHeader).toHaveBeenCalledWith('X-NextRung-Assessments-Degraded', '1');
        });
    });

    // ─── POST /my ────────────────────────────────────────────
    describe('POST /my — list current user assessments', () => {
        it('should return assessments for the requested user', async () => {
            const result = await callRoute('post', '/my', {
                body: { upn: 'test@test.com' }
            });

            expect(res.json).toHaveBeenCalled();
            expect(result.body).toEqual(SAMPLE_ASSESSMENTS);
            expect(mockClient.queryDocuments.mock.calls[0][1]).toEqual({
                query: 'SELECT * FROM r WHERE r.deleted=false AND r.author.upn = @upn',
                parameters: [{ name: '@upn', value: 'test@test.com' }]
            });
        });

        it('should degrade to an empty list when query setup fails synchronously', async () => {
            mockClient.queryDocuments.mockImplementation(() => {
                throw Object.assign(new Error('Database unavailable'), { code: 503 });
            });

            const result = await callRoute('post', '/my', {
                body: { upn: 'test@test.com' }
            });

            expect(res.statusCode).toBe(200);
            expect(result.body).toEqual([]);
            expect(res.setHeader).toHaveBeenCalledWith('X-NextRung-Assessments-Degraded', '1');
        });
    });

    // ─── GET /:id ────────────────────────────────────────────
    describe('GET /:id — get single assessment', () => {
        it('should return the assessment', async () => {
            const result = await callRoute('get', '/:id', { params: { id: 'assess-1' } });
            expect(res.send).toHaveBeenCalled();
            expect(result.body.id).toBe('assess-1');
            expect(result.body.title).toBe('Test Assessment');
        });

        it('should construct correct document link', async () => {
            await callRoute('get', '/:id', { params: { id: 'assess-1' } });
            expect(mockClient.readDocumentAsync).toHaveBeenCalledWith(
                'dbs/testdb/colls/Assessments/docs/assess-1'
            );
        });
    });

    // ─── POST / ──────────────────────────────────────────────
    describe('POST / — create assessment', () => {
        it('should create and return assessment', async () => {
            const newAssessment = { title: 'New Assessment', category: 'test' };
            const result = await callRoute('post', '/', { body: newAssessment });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.title).toBe('New Assessment');
            expect(mockClient.createDocumentAsync).toHaveBeenCalled();
        });

        it('should set default metadata when missing', async () => {
            const newAssessment = { title: 'Minimal Assessment' };
            await callRoute('post', '/', { body: newAssessment });
            const createdDoc = mockClient.createDocumentAsync.mock.calls[0][1];
            expect(createdDoc.deleted).toBe(false);
            expect(createdDoc.created).toBeDefined();
            expect(createdDoc.id).toBeDefined();
        });

        it('should return 401 when user is not authenticated', async () => {
            const result = await callRoute('post', '/', { body: { title: 'Test' }, user: null });
            expect(res.statusCode).toBe(401);
            expect(result.body.error).toBe('Not authenticated');
        });

        it('should return 500 when createDocument fails', async () => {
            mockClient.createDocumentAsync.mockReturnValue(
                qReject({ message: 'DB error' })
            );
            const result = await callRoute('post', '/', { body: { title: 'Test' } });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toBe('Failed to create assessment');
        });

        it('should return 400 when title is missing', async () => {
            const result = await callRoute('post', '/', { body: { category: 'test' } });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
            expect(Array.isArray(result.body.details)).toBe(true);
        });
    });

    // ─── PUT /:id ────────────────────────────────────────────
    describe('PUT /:id — update assessment', () => {
        it('should update and return assessment', async () => {
            const result = await callRoute('put', '/:id', {
                params: { id: 'assess-1' },
                body: { title: 'Updated Title' }
            });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.title).toBe('Updated Title');
            expect(result.body.lastUpdated).toBeDefined();
        });

        it('should preserve assessment id on update', async () => {
            await callRoute('put', '/:id', {
                params: { id: 'assess-1' },
                body: { title: 'Updated' }
            });
            const upsertedDoc = mockClient.upsertDocumentAsync.mock.calls[0][1];
            expect(upsertedDoc.id).toBe('assess-1');
        });

        it('should return 404 when assessment not found', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qReject(new Error('Not found'))
            );
            const result = await callRoute('put', '/:id', {
                params: { id: 'nonexistent' },
                body: { title: 'Updated' }
            });
            expect(res.statusCode).toBe(404);
            expect(result.body.error).toBe('Assessment not found');
        });

        it('should return 500 when upsert fails', async () => {
            mockClient.upsertDocumentAsync.mockReturnValue(
                qReject(new Error('Upsert error'))
            );
            const result = await callRoute('put', '/:id', {
                params: { id: 'assess-1' },
                body: { title: 'Updated' }
            });
            expect(res.statusCode).toBe(500);
            expect(result.body.error).toBe('Failed to update assessment');
        });
    });

    // ─── DELETE /:id ─────────────────────────────────────────
    describe('DELETE /:id — soft delete assessment', () => {
        it('should mark assessment as deleted and return true', async () => {
            await callRoute('delete', '/:id', { params: { id: 'assess-1' } });
            expect(res.send).toHaveBeenCalledWith(true);
            const upsertedDoc = mockClient.upsertDocumentAsync.mock.calls[0][1];
            expect(upsertedDoc.deleted).toBe(true);
        });

        it('should return false when upsert fails', async () => {
            mockClient.upsertDocumentAsync.mockReturnValue(
                qReject(new Error('Upsert error'))
            );
            await callRoute('delete', '/:id', { params: { id: 'assess-1' } });
            expect(res.send).toHaveBeenCalledWith(false);
        });
    });

    // ─── PUT /:id/status ─────────────────────────────────────
    describe('PUT /:id/status — update assessment status', () => {
        it('should update status to a valid value', async () => {
            const result = await callRoute('put', '/:id/status', {
                params: { id: 'assess-1' },
                body: { status: 'completed' }
            });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.status).toBe('completed');
            expect(result.body.lastUpdated).toBeDefined();
        });

        it('should accept all valid statuses', async () => {
            const validStatuses = ['draft', 'in-progress', 'completed', 'submitted', 'archived'];
            for (const status of validStatuses) {
                // Reset mocks for each iteration
                res.statusCode = 200;
                res.body = null;
                res.json.mockClear();
                mockClient.readDocumentAsync.mockReturnValue(
                    qResolve({ resource: JSON.parse(JSON.stringify(SAMPLE_ASSESSMENT)) })
                );
                mockClient.upsertDocumentAsync.mockImplementation((_, doc) =>
                    qResolve({ resource: { ...doc } })
                );
                const result = await callRoute('put', '/:id/status', {
                    params: { id: 'assess-1' },
                    body: { status }
                });
                expect(result.body.status).toBe(status);
            }
        });

        it('should return 400 for invalid status', async () => {
            const result = await callRoute('put', '/:id/status', {
                params: { id: 'assess-1' },
                body: { status: 'invalid-status' }
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toContain('Invalid status');
        });

        it('should return 400 when status is missing', async () => {
            const result = await callRoute('put', '/:id/status', {
                params: { id: 'assess-1' },
                body: {}
            });
            expect(res.statusCode).toBe(400);
        });

        it('should return 404 when assessment not found', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qReject(new Error('Not found'))
            );
            const result = await callRoute('put', '/:id/status', {
                params: { id: 'nonexistent' },
                body: { status: 'completed' }
            });
            expect(res.statusCode).toBe(404);
        });

        it('should return 500 when upsert fails', async () => {
            mockClient.upsertDocumentAsync.mockReturnValue(
                qReject(new Error('DB error'))
            );
            const result = await callRoute('put', '/:id/status', {
                params: { id: 'assess-1' },
                body: { status: 'completed' }
            });
            expect(res.statusCode).toBe(500);
        });
    });

    // ─── PUT /:id/responses ──────────────────────────────────
    describe('PUT /:id/responses — save assessment responses', () => {
        it('should merge responses and return updated assessment', async () => {
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: {
                    sections: {
                        delivery: { scores: { q1: 5 } }
                    }
                }
            });
            expect(res.json).toHaveBeenCalled();
            expect(result.body.sections.delivery).toBeDefined();
            expect(result.body.sections.delivery.scores.q1).toBe(5);
        });

        it('should preserve existing sections when merging', async () => {
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: {
                    sections: {
                        delivery: { scores: { q1: 5 } }
                    }
                }
            });
            // Original readiness section should still exist
            expect(result.body.sections.readiness).toBeDefined();
            expect(result.body.sections.readiness.scores.q1).toBe(3);
        });

        it('should auto-set status to in-progress from draft', async () => {
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: { sections: { readiness: { scores: { q3: 5 } } } }
            });
            expect(result.body.status).toBe('in-progress');
        });

        it('should not change status if not draft', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qResolve({
                    resource: {
                        ...SAMPLE_ASSESSMENT,
                        status: 'completed',
                        unlockedForEdit: true,
                        sections: { readiness: { title: 'Readiness', scores: {} } }
                    }
                })
            );
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: { sections: { readiness: { scores: { q1: 3 } } } }
            });
            expect(result.body.status).toBe('completed');
        });

        it('should block edits on locked completed assessment', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qResolve({
                    resource: {
                        ...SAMPLE_ASSESSMENT,
                        status: 'completed',
                        sections: { readiness: { title: 'Readiness', scores: {} } }
                    }
                })
            );
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: { sections: { readiness: { scores: { q1: 3 } } } }
            });
            expect(res.statusCode).toBe(403);
            expect(result.body.locked).toBe(true);
        });

        it('should accept responses via body.responses key', async () => {
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: {
                    responses: {
                        delivery: { q1: 4 }
                    }
                }
            });
            expect(result.body.sections.delivery).toBeDefined();
        });

        it('should return 404 when assessment not found', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qReject(new Error('Not found'))
            );
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'nonexistent' },
                body: { sections: {} }
            });
            expect(res.statusCode).toBe(404);
        });

        it('should return 400 when both sections and responses are missing', async () => {
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: {}
            });
            expect(res.statusCode).toBe(400);
            expect(result.body.error).toBe('Validation failed');
        });

        it('should return 500 when upsert fails', async () => {
            mockClient.upsertDocumentAsync.mockReturnValue(
                qReject(new Error('DB error'))
            );
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: { sections: {} }
            });
            expect(res.statusCode).toBe(500);
        });
    });

    // ─── Per-type edit lock override ─────────────────────────────────
    describe('Per-type allowEditAfterCompletion override', () => {
        it('should allow edit when per-type override is true and system config says no', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qResolve({
                    resource: {
                        ...SAMPLE_ASSESSMENT,
                        status: 'completed',
                        category: 'test-type',
                        sections: { readiness: { title: 'Readiness', scores: {} } }
                    }
                })
            );
            // Return assessment type with allowEditAfterCompletion: true
            mockClient.queryDocuments.mockImplementation((collLink) => {
                if (collLink && collLink.includes('AssessmentTypes')) {
                    return {
                        toArrayAsync: jest.fn(() => qResolve({ feed: [{ id: 'test-type', allowEditAfterCompletion: true }] }))
                    };
                }
                return {
                    toArrayAsync: jest.fn(() => qResolve({ feed: JSON.parse(JSON.stringify(SAMPLE_ASSESSMENTS)) }))
                };
            });
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: { sections: { readiness: { scores: { q1: 3 } } } }
            });
            // Should be allowed (not 403) because per-type override says true
            expect(res.statusCode).not.toBe(403);
        });

        it('should block edit when per-type override is false and system config says yes', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qResolve({
                    resource: {
                        ...SAMPLE_ASSESSMENT,
                        status: 'completed',
                        category: 'strict-type',
                        sections: { readiness: { title: 'Readiness', scores: {} } }
                    }
                })
            );
            // Return assessment type with allowEditAfterCompletion: false
            mockClient.queryDocuments.mockImplementation((collLink) => {
                if (collLink && collLink.includes('AssessmentTypes')) {
                    return {
                        toArrayAsync: jest.fn(() => qResolve({ feed: [{ id: 'strict-type', allowEditAfterCompletion: false }] }))
                    };
                }
                return {
                    toArrayAsync: jest.fn(() => qResolve({ feed: JSON.parse(JSON.stringify(SAMPLE_ASSESSMENTS)) }))
                };
            });
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: { sections: { readiness: { scores: { q1: 3 } } } }
            });
            expect(res.statusCode).toBe(403);
            expect(result.body.locked).toBe(true);
        });

        it('should inherit from system config when per-type override is null', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qResolve({
                    resource: {
                        ...SAMPLE_ASSESSMENT,
                        status: 'completed',
                        category: 'default-type',
                        sections: { readiness: { title: 'Readiness', scores: {} } }
                    }
                })
            );
            // Return assessment type with allowEditAfterCompletion: null (inherit)
            mockClient.queryDocuments.mockImplementation((collLink) => {
                if (collLink && collLink.includes('AssessmentTypes')) {
                    return {
                        toArrayAsync: jest.fn(() => qResolve({ feed: [{ id: 'default-type', allowEditAfterCompletion: null }] }))
                    };
                }
                return {
                    toArrayAsync: jest.fn(() => qResolve({ feed: JSON.parse(JSON.stringify(SAMPLE_ASSESSMENTS)) }))
                };
            });
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: { sections: { readiness: { scores: { q1: 3 } } } }
            });
            // System config has allowEditCompleted: false, so should be blocked
            expect(res.statusCode).toBe(403);
            expect(result.body.locked).toBe(true);
        });

        it('should inherit from system config when assessment type not found', async () => {
            mockClient.readDocumentAsync.mockReturnValue(
                qResolve({
                    resource: {
                        ...SAMPLE_ASSESSMENT,
                        status: 'completed',
                        category: 'nonexistent-type',
                        sections: { readiness: { title: 'Readiness', scores: {} } }
                    }
                })
            );
            // Return empty for type lookup
            mockClient.queryDocuments.mockImplementation((collLink) => {
                if (collLink && collLink.includes('AssessmentTypes')) {
                    return {
                        toArrayAsync: jest.fn(() => qResolve({ feed: [] }))
                    };
                }
                return {
                    toArrayAsync: jest.fn(() => qResolve({ feed: JSON.parse(JSON.stringify(SAMPLE_ASSESSMENTS)) }))
                };
            });
            const result = await callRoute('put', '/:id/responses', {
                params: { id: 'assess-1' },
                body: { sections: { readiness: { scores: { q1: 3 } } } }
            });
            // Falls through to system config (allowEditCompleted: false) → locked
            expect(res.statusCode).toBe(403);
            expect(result.body.locked).toBe(true);
        });
    });
});
