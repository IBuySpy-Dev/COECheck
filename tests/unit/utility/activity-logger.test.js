/**
 * Tests for activity-logger utility
 * Validates activity logging to dev JSON file and Cosmos DB,
 * plus activity retrieval with filtering and pagination.
 */

const path = require('path');
const crypto = require('crypto');

const DEV_ACTIVITY_PATH = path.resolve(
    __dirname, '..', '..', '..', 'app', 'config', 'dev-fallback', 'coecheck', 'data', 'activity.json'
);

describe('activity-logger', () => {
    let activityLogger;
    let mockFs;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        jest.resetModules();

        // Deterministic UUID
        jest.spyOn(crypto, 'randomUUID').mockReturnValue('test-uuid-001');

        mockFs = {
            existsSync: jest.fn().mockReturnValue(false),
            readFileSync: jest.fn().mockReturnValue('[]'),
            writeFileSync: jest.fn(),
        };

        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return { ...actual, ...mockFs };
        });

        // Mock the data module for Cosmos DB calls
        jest.mock(path.resolve(__dirname, '..', '..', '..', 'app', 'config', 'data'), () => ({
            docDbClient: jest.fn().mockResolvedValue({
                createDocumentAsync: jest.fn().mockResolvedValue({}),
                queryDocuments: jest.fn().mockReturnValue({
                    toArrayAsync: jest.fn().mockResolvedValue({ feed: [] })
                }),
            }),
            db: 'testdb',
        }), { virtual: true });
    });

    afterEach(() => {
        process.env.NODE_ENV = originalNodeEnv;
        jest.restoreAllMocks();
        jest.resetModules();
    });

    function loadModule() {
        activityLogger = require('../../../app/utility/activity-logger');
    }

    describe('ACTIONS', () => {
        it('should export all expected action types', () => {
            loadModule();
            const expected = [
                'LOGIN', 'ROLE_CHANGE', 'USER_DEACTIVATE', 'USER_ACTIVATE',
                'USER_REGISTER', 'ASSESSMENT_CREATE', 'ASSESSMENT_UPDATE', 'ASSESSMENT_DELETE',
            ];
            expected.forEach(action => {
                expect(activityLogger.ACTIONS[action]).toBe(action);
            });
        });
    });

    describe('logActivity — development mode', () => {
        beforeEach(() => {
            process.env.NODE_ENV = 'development';
        });

        it('should create a new activity file if none exists', async () => {
            mockFs.existsSync.mockReturnValue(false);
            loadModule();

            await activityLogger.logActivity('user1', 'LOGIN', { browser: 'Chrome' });

            expect(mockFs.writeFileSync).toHaveBeenCalledTimes(1);
            const written = JSON.parse(mockFs.writeFileSync.mock.calls[0][1]);
            expect(written).toHaveLength(1);
            expect(written[0]).toMatchObject({
                id: 'test-uuid-001',
                userId: 'user1',
                action: 'LOGIN',
                details: { browser: 'Chrome' },
            });
        });

        it('should append to existing activities', async () => {
            const existing = [{ id: 'old', userId: 'other', action: 'LOGIN', timestamp: '2025-01-01T00:00:00.000Z' }];
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readFileSync.mockReturnValue(JSON.stringify(existing));
            loadModule();

            await activityLogger.logActivity('user2', 'ASSESSMENT_CREATE', {});

            const written = JSON.parse(mockFs.writeFileSync.mock.calls[0][1]);
            expect(written).toHaveLength(2);
            expect(written[1].userId).toBe('user2');
        });

        it('should include correlationId and ip from request', async () => {
            mockFs.existsSync.mockReturnValue(false);
            loadModule();

            const req = { correlationId: 'corr-123', ip: '10.0.0.1' };
            await activityLogger.logActivity('user1', 'LOGIN', null, req);

            const written = JSON.parse(mockFs.writeFileSync.mock.calls[0][1]);
            expect(written[0].correlationId).toBe('corr-123');
            expect(written[0].ip).toBe('10.0.0.1');
        });

        it('should set details to empty object when null', async () => {
            mockFs.existsSync.mockReturnValue(false);
            loadModule();

            await activityLogger.logActivity('user1', 'LOGIN', null);

            const written = JSON.parse(mockFs.writeFileSync.mock.calls[0][1]);
            expect(written[0].details).toEqual({});
        });

        it('should not throw when fs write fails', async () => {
            mockFs.existsSync.mockReturnValue(false);
            mockFs.writeFileSync.mockImplementation(() => { throw new Error('disk full'); });
            loadModule();

            // Should not throw
            await expect(activityLogger.logActivity('user1', 'LOGIN', {})).resolves.toBeUndefined();
        });
    });

    describe('logActivity — production mode', () => {
        beforeEach(() => {
            process.env.NODE_ENV = 'production';
        });

        it('should call Cosmos DB createDocument', async () => {
            const mockCreateDocument = jest.fn().mockResolvedValue({ resource: {} });
            jest.mock(path.resolve(__dirname, '..', '..', '..', 'app', 'config', 'cosmos-connection-manager'), () => {
                return jest.fn().mockImplementation(() => ({
                    createDocument: mockCreateDocument,
                    queryDocuments: jest.fn().mockResolvedValue([]),
                }));
            }, { virtual: true });
            loadModule();

            await activityLogger.logActivity('user1', 'LOGIN', { source: 'web' });

            expect(mockCreateDocument).toHaveBeenCalledWith(
                'Activity',
                expect.objectContaining({
                    id: 'test-uuid-001',
                    userId: 'user1',
                    action: 'LOGIN',
                    details: { source: 'web' },
                })
            );
        });

        it('should not throw when Cosmos DB write fails', async () => {
            jest.mock(path.resolve(__dirname, '..', '..', '..', 'app', 'config', 'cosmos-connection-manager'), () => {
                return jest.fn().mockImplementation(() => ({
                    createDocument: jest.fn().mockRejectedValue(new Error('cosmos down')),
                }));
            }, { virtual: true });
            loadModule();

            await expect(activityLogger.logActivity('user1', 'LOGIN', {})).resolves.toBeUndefined();
        });
    });

    describe('getActivities — development mode', () => {
        beforeEach(() => {
            process.env.NODE_ENV = 'development';
        });

        const SAMPLE_ACTIVITIES = [
            { id: '1', userId: 'alice', action: 'LOGIN', timestamp: '2025-01-03T10:00:00Z' },
            { id: '2', userId: 'bob', action: 'ASSESSMENT_CREATE', timestamp: '2025-01-02T10:00:00Z' },
            { id: '3', userId: 'alice', action: 'ASSESSMENT_UPDATE', timestamp: '2025-01-01T10:00:00Z' },
            { id: '4', userId: 'alice', action: 'LOGIN', timestamp: '2025-01-04T10:00:00Z' },
        ];

        it('should return all activities sorted by timestamp desc', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readFileSync.mockReturnValue(JSON.stringify(SAMPLE_ACTIVITIES));
            loadModule();

            const result = await activityLogger.getActivities();
            expect(result.items).toHaveLength(4);
            expect(result.items[0].id).toBe('4'); // most recent
            expect(result.total).toBe(4);
            expect(result.page).toBe(1);
        });

        it('should filter by userId', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readFileSync.mockReturnValue(JSON.stringify(SAMPLE_ACTIVITIES));
            loadModule();

            const result = await activityLogger.getActivities({ userId: 'alice' });
            expect(result.items).toHaveLength(3);
            result.items.forEach(item => expect(item.userId).toBe('alice'));
        });

        it('should filter by action', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readFileSync.mockReturnValue(JSON.stringify(SAMPLE_ACTIVITIES));
            loadModule();

            const result = await activityLogger.getActivities({ action: 'LOGIN' });
            expect(result.items).toHaveLength(2);
            result.items.forEach(item => expect(item.action).toBe('LOGIN'));
        });

        it('should filter by date range', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readFileSync.mockReturnValue(JSON.stringify(SAMPLE_ACTIVITIES));
            loadModule();

            const result = await activityLogger.getActivities({
                startDate: '2025-01-02T00:00:00Z',
                endDate: '2025-01-03T23:59:59Z'
            });
            expect(result.items).toHaveLength(2);
        });

        it('should paginate results', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readFileSync.mockReturnValue(JSON.stringify(SAMPLE_ACTIVITIES));
            loadModule();

            const result = await activityLogger.getActivities({ page: 2, pageSize: 2 });
            expect(result.items).toHaveLength(2);
            expect(result.page).toBe(2);
            expect(result.pageSize).toBe(2);
            expect(result.totalPages).toBe(2);
            expect(result.total).toBe(4);
        });

        it('should return empty result when file does not exist', async () => {
            mockFs.existsSync.mockReturnValue(false);
            loadModule();

            const result = await activityLogger.getActivities();
            expect(result.items).toEqual([]);
            expect(result.total).toBe(0);
        });
    });

    describe('getActivities — production mode', () => {
        beforeEach(() => {
            process.env.NODE_ENV = 'production';
        });

        it('should return paginated results from Cosmos DB', async () => {
            const mockQueryDocuments = jest.fn()
                .mockResolvedValueOnce([5]) // count query
                .mockResolvedValueOnce([{ id: 'c1' }, { id: 'c2' }]); // data query
            jest.mock(path.resolve(__dirname, '..', '..', '..', 'app', 'config', 'cosmos-connection-manager'), () => {
                return jest.fn().mockImplementation(() => ({
                    createDocument: jest.fn().mockResolvedValue({ resource: {} }),
                    queryDocuments: mockQueryDocuments,
                }));
            }, { virtual: true });
            loadModule();

            const result = await activityLogger.getActivities({ page: 1, pageSize: 10 });
            expect(result.total).toBe(5);
            expect(result.items).toHaveLength(2);
            expect(result.totalPages).toBe(1);
        });

        it('should return empty result on Cosmos DB error', async () => {
            jest.mock(path.resolve(__dirname, '..', '..', '..', 'app', 'config', 'cosmos-connection-manager'), () => {
                return jest.fn().mockImplementation(() => ({
                    createDocument: jest.fn(),
                    queryDocuments: jest.fn().mockRejectedValue(new Error('connection failed')),
                }));
            }, { virtual: true });
            loadModule();

            const result = await activityLogger.getActivities();
            expect(result.items).toEqual([]);
            expect(result.total).toBe(0);
        });
    });
});
