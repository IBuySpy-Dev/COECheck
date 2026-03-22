/**
 * Tests for require-flag middleware
 * Validates feature flag gating, fallback behavior, and edge cases.
 */

const path = require('path');

// Mutable mock flags — prefixed with 'mock' so jest.mock() factories can reference it
let mockFlagFileContent = {};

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

// Mock Cosmos connection manager for production path
jest.mock('../../../app/config/cosmos-connection-manager', () => {
    return jest.fn().mockImplementation(() => ({
        getClient: jest.fn().mockResolvedValue({}),
        queryDocuments: jest.fn().mockResolvedValue([]),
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

        // Re-apply mocks after resetModules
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
                getClient: jest.fn().mockResolvedValue({}),
                queryDocuments: jest.fn().mockResolvedValue([]),
            }));
        });

        mockFlagFileContent = JSON.parse(JSON.stringify(defaultFlags));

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
            // Make the file read throw
            mockFlagFileContent = null;
            const fsMock = require('fs');
            fsMock.readFileSync.mockImplementation((filePath) => {
                if (filePath.includes('feature-flags.json')) {
                    throw new Error('File not found');
                }
                return jest.requireActual('fs').readFileSync(filePath);
            });

            jest.resetModules();
            jest.mock('fs', () => fsMock);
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
            jest.mock('fs', () => fsMock);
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
            const CosmosConnectionManager = require('../../../app/config/cosmos-connection-manager');
            CosmosConnectionManager.mockImplementation(() => ({
                getClient: jest.fn().mockResolvedValue({}),
                queryDocuments: jest.fn().mockResolvedValue([{
                    flags: {
                        'view-modes': { enabled: true, status: 'ga' },
                    },
                }]),
            }));

            jest.resetModules();
            jest.mock('../../../app/config/cosmos-connection-manager', () => CosmosConnectionManager);
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = prodRequireFlag('view-modes');
            await middleware(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it('should return 404 when Cosmos flag is disabled', async () => {
            const CosmosConnectionManager = require('../../../app/config/cosmos-connection-manager');
            CosmosConnectionManager.mockImplementation(() => ({
                getClient: jest.fn().mockResolvedValue({}),
                queryDocuments: jest.fn().mockResolvedValue([{
                    flags: {
                        'excel-import': { enabled: false, status: 'hidden' },
                    },
                }]),
            }));

            jest.resetModules();
            jest.mock('../../../app/config/cosmos-connection-manager', () => CosmosConnectionManager);
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = prodRequireFlag('excel-import');
            await middleware(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should fall back to defaults when Cosmos query returns empty', async () => {
            const CosmosConnectionManager = require('../../../app/config/cosmos-connection-manager');
            CosmosConnectionManager.mockImplementation(() => ({
                getClient: jest.fn().mockResolvedValue({}),
                queryDocuments: jest.fn().mockResolvedValue([]),
            }));

            jest.resetModules();
            jest.mock('../../../app/config/cosmos-connection-manager', () => CosmosConnectionManager);
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            // 'system-config' is enabled in DEFAULT_FLAGS
            const middleware = prodRequireFlag('system-config');
            await middleware(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it('should fall back to defaults when Cosmos query throws', async () => {
            const CosmosConnectionManager = require('../../../app/config/cosmos-connection-manager');
            CosmosConnectionManager.mockImplementation(() => ({
                getClient: jest.fn().mockResolvedValue({}),
                queryDocuments: jest.fn().mockRejectedValue(new Error('Cosmos error')),
            }));

            jest.resetModules();
            jest.mock('../../../app/config/cosmos-connection-manager', () => CosmosConnectionManager);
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
                flags: {
                    'test-flag': { enabled: false, status: 'hidden' },
                },
            };

            jest.resetModules();
            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    readFileSync: jest.fn((filePath) => {
                        if (filePath.includes('feature-flags.json')) {
                            return JSON.stringify(mockFlagFileContent);
                        }
                        return actual.readFileSync(filePath);
                    }),
                };
            });
            process.env.NODE_ENV = 'development';
            const freshRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = freshRequireFlag('test-flag');
            await middleware(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should call next() if outer try/catch catches an unexpected error', async () => {
            // Force an error in the try block by making the dev mode check itself throw
            jest.resetModules();
            // Simulate getClient throwing in production mode
            jest.mock('../../../app/config/cosmos-connection-manager', () => {
                return jest.fn().mockImplementation(() => ({
                    getClient: jest.fn().mockRejectedValue(new Error('Connection failed')),
                }));
            });
            process.env.NODE_ENV = 'production';
            const prodRequireFlag = require('../../../app/middleware/require-flag');

            const middleware = prodRequireFlag('view-modes');
            await middleware(req, res, next);

            // The outer catch should call next() to avoid blocking the request
            expect(next).toHaveBeenCalled();
        });
    });
});
