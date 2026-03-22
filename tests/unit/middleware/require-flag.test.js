/**
 * Tests for require-flag middleware
 * Validates feature flag gating, fallback behavior, and edge cases.
 */

// Mutable mock data — prefixed with 'mock' so jest.mock() factories can reference it
let mockFlagFileContent = {};
let mockCosmosQueryResult = [];
let mockCosmosGetClientError = null;
let mockCosmosQueryError = null;

jest.mock('fs', () => {
    const actual = jest.requireActual('fs');
    return {
        ...actual,
        readFileSync: jest.fn((filePath, encoding) => {
            if (filePath.includes('feature-flags.json')) {
                return JSON.stringify(mockFlagFileContent);
            }
            return actual.readFileSync(filePath, encoding);
        }),
    };
});

jest.mock('../../../app/config/cosmos-connection-manager', () => {
    return jest.fn().mockImplementation(() => ({
        getClient: jest.fn().mockImplementation(() => {
            if (mockCosmosGetClientError) {
                return Promise.reject(mockCosmosGetClientError);
            }
            return Promise.resolve({});
        }),
        queryDocuments: jest.fn().mockImplementation(() => {
            if (mockCosmosQueryError) {
                return Promise.reject(mockCosmosQueryError);
            }
            return Promise.resolve(mockCosmosQueryResult);
        }),
    }));
});

describe('require-flag middleware', () => {
    let requireFlag;
    let req, res, next;
    let originalNodeEnv;

    const defaultFlags = {
        flags: {
            'view-modes': { enabled: true, status: 'ga' },
            'system-config': { enabled: true, status: 'ga' },
            'excel-import': { enabled: false, status: 'hidden' },
            'ai-assistant': { enabled: false, status: 'hidden' },
        },
    };

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        jest.resetModules();

        mockFlagFileContent = JSON.parse(JSON.stringify(defaultFlags));
        mockCosmosQueryResult = [];
        mockCosmosGetClientError = null;
        mockCosmosQueryError = null;

        process.env.NODE_ENV = 'development';
        requireFlag = require('../../../app/middleware/require-flag');

        req = {};
        res = {
            status: jest.fn(() => res),
            json: jest.fn(() => res),
        };
        next = jest.fn();
    });

    afterEach(() => {
        process.env.NODE_ENV = originalNodeEnv;
        jest.restoreAllMocks();
    });

    describe('development mode', () => {
        it('should call next() when flag is enabled', async () => {
            const middleware = requireFlag('view-modes');
            await middleware(req, res, next);

            expect(next).toHaveBeenCalled();
            expect(res.status).not.toHaveBeenCalled();
        });

        it('should return 404 when flag is disabled', async () => {
            const middleware = requireFlag('excel-import');
            await middleware(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: 'Not found' });
            expect(next).not.toHaveBeenCalled();
        });

        it('should return 404 when flag does not exist', async () => {
            const middleware = requireFlag('nonexistent-flag');
            await middleware(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(next).not.toHaveBeenCalled();
        });

        it('should fall back to DEFAULT_FLAGS when flags file is unreadable', async () => {
            const fsMock = require('fs');
            fsMock.readFileSync.mockImplementation((filePath) => {
                if (filePath.includes('feature-flags.json')) {
                    throw new Error('File not found');
                }
                return jest.requireActual('fs').readFileSync(filePath);
            });

            // Re-require to get fresh module with throwing fs mock
            jest.resetModules();
            process.env.NODE_ENV = 'development';
            const freshRequireFlag = require('../../../app/middleware/require-flag');

            // 'system-config' is enabled in DEFAULT_FLAGS
            const middleware = freshRequireFlag('system-config');
            await middleware(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it('should return 404 for flags disabled in defaults when file is unreadable', async () => {
            const fsMock = require('fs');
            fsMock.readFileSync.mockImplementation((filePath) => {
                if (filePath.includes('feature-flags.json')) {
                    throw new Error('File not found');
                }
                return jest.requireActual('fs').readFileSync(filePath);
            });

            jest.resetModules();
            process.env.NODE_ENV = 'development';
            const freshRequireFlag = require('../../../app/middleware/require-flag');

            // 'excel-import' is disabled in DEFAULT_FLAGS
            const middleware = freshRequireFlag('excel-import');
            await middleware(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });
    });

    describe('production mode', () => {
        it('should query Cosmos DB for flags and allow enabled flag', async () => {
            mockCosmosQueryResult = [{
                flags: { 'view-modes': { enabled: true, status: 'ga' } },
            }];

            jest.resetModules();
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = prodRequireFlag('view-modes');
            await middleware(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it('should return 404 when Cosmos flag is disabled', async () => {
            mockCosmosQueryResult = [{
                flags: { 'excel-import': { enabled: false, status: 'hidden' } },
            }];

            jest.resetModules();
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = prodRequireFlag('excel-import');
            await middleware(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should fall back to defaults when Cosmos query returns empty', async () => {
            mockCosmosQueryResult = [];

            jest.resetModules();
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            // 'system-config' is enabled in DEFAULT_FLAGS
            const middleware = prodRequireFlag('system-config');
            await middleware(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it('should fall back to defaults when Cosmos query throws', async () => {
            mockCosmosQueryError = new Error('Cosmos error');

            jest.resetModules();
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = prodRequireFlag('system-config');
            await middleware(req, res, next);

            expect(next).toHaveBeenCalled();
        });
    });

    describe('edge cases', () => {
        it('should be a factory function returning middleware', () => {
            const middleware = requireFlag('view-modes');
            expect(typeof middleware).toBe('function');
        });

        it('should handle flag with enabled=false explicitly', async () => {
            mockFlagFileContent = {
                flags: { 'test-flag': { enabled: false, status: 'hidden' } },
            };

            jest.resetModules();
            process.env.NODE_ENV = 'development';
            const freshRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = freshRequireFlag('test-flag');
            await middleware(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should call next() if outer try/catch catches an unexpected error', async () => {
            mockCosmosGetClientError = new Error('Connection failed');

            jest.resetModules();
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = prodRequireFlag('view-modes');
            await middleware(req, res, next);

            expect(next).toHaveBeenCalled();
        });
    });
});
