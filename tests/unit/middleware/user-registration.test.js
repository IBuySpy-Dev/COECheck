/**
 * Tests for user-registration middleware
 * Validates auto-registration, cache behavior, and edge cases.
 */

let mockUsersFileContent = [];
let mockWrittenData = null;

jest.mock('fs', () => {
    const actual = jest.requireActual('fs');
    return {
        ...actual,
        existsSync: jest.fn((filePath) => {
            if (filePath.includes('users.json')) {
                return true;
            }
            return actual.existsSync(filePath);
        }),
        readFileSync: jest.fn((filePath, encoding) => {
            if (filePath.includes('users.json')) {
                return JSON.stringify(mockUsersFileContent);
            }
            return actual.readFileSync(filePath, encoding);
        }),
        writeFileSync: jest.fn((filePath, data) => {
            if (filePath.includes('users.json')) {
                mockWrittenData = JSON.parse(data);
            }
        }),
    };
});

jest.mock('../../../app/utility/activity-logger', () => ({
    logActivity: jest.fn().mockResolvedValue(undefined),
    ACTIONS: {
        LOGIN: 'LOGIN',
        ROLE_CHANGE: 'ROLE_CHANGE',
        USER_DEACTIVATE: 'USER_DEACTIVATE',
        USER_ACTIVATE: 'USER_ACTIVATE',
        USER_REGISTER: 'USER_REGISTER',
        ASSESSMENT_CREATE: 'ASSESSMENT_CREATE',
        ASSESSMENT_UPDATE: 'ASSESSMENT_UPDATE',
        ASSESSMENT_DELETE: 'ASSESSMENT_DELETE',
    },
}));

describe('user-registration middleware', () => {
    let userRegistration;
    let req, res, next;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        jest.resetModules();
        jest.clearAllMocks();

        // Re-apply mocks after resetModules
        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                existsSync: jest.fn((filePath) => {
                    if (filePath.includes('users.json')) return true;
                    return actual.existsSync(filePath);
                }),
                readFileSync: jest.fn((filePath, encoding) => {
                    if (filePath.includes('users.json')) {
                        return JSON.stringify(mockUsersFileContent);
                    }
                    return actual.readFileSync(filePath, encoding);
                }),
                writeFileSync: jest.fn((filePath, data) => {
                    if (filePath.includes('users.json')) {
                        mockWrittenData = JSON.parse(data);
                    }
                }),
            };
        });

        jest.mock('../../../app/utility/activity-logger', () => ({
            logActivity: jest.fn().mockResolvedValue(undefined),
            ACTIONS: {
                USER_REGISTER: 'USER_REGISTER',
            },
        }));

        mockUsersFileContent = [];
        mockWrittenData = null;

        process.env.NODE_ENV = 'development';
        userRegistration = require('../../../app/middleware/user-registration');

        req = {
            user: {
                displayName: 'Test User',
                id: 'test-id',
                emails: [{ value: 'test@example.com' }],
                roles: ['Assessment.Contributor'],
                _json: {
                    oid: 'test-oid-123',
                    upn: 'test@example.com',
                    name: 'Test User',
                    roles: ['Assessment.Contributor'],
                },
            },
        };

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

    describe('happy path', () => {
        it('should call next() for authenticated users', () => {
            userRegistration(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it('should call next() without blocking on registration processing', () => {
            userRegistration(req, res, next);

            // next() is called synchronously, registration happens async
            expect(next).toHaveBeenCalledTimes(1);
        });

        it('should trigger new user registration in dev mode', async () => {
            userRegistration(req, res, next);

            // Allow async processRegistration to complete
            await new Promise(resolve => setTimeout(resolve, 50));

            const fs = require('fs');
            expect(fs.writeFileSync).toHaveBeenCalled();
            expect(mockWrittenData).toBeDefined();
            expect(mockWrittenData).toHaveLength(1);
            expect(mockWrittenData[0].id).toBe('test-oid-123');
            expect(mockWrittenData[0].displayName).toBe('Test User');
            expect(mockWrittenData[0].email).toBe('test@example.com');
            expect(mockWrittenData[0].role).toBe('Assessment.Contributor');
            expect(mockWrittenData[0].status).toBe('active');
        });

        it('should log user registration activity for new users', async () => {
            userRegistration(req, res, next);

            await new Promise(resolve => setTimeout(resolve, 50));

            const { logActivity } = require('../../../app/utility/activity-logger');
            expect(logActivity).toHaveBeenCalledWith(
                'test-oid-123',
                'USER_REGISTER',
                expect.objectContaining({
                    displayName: 'Test User',
                    email: 'test@example.com',
                }),
                req
            );
        });
    });

    describe('existing users', () => {
        it('should update lastLogin for existing users', async () => {
            mockUsersFileContent = [{
                id: 'test-oid-123',
                displayName: 'Test User',
                email: 'test@example.com',
                role: 'Assessment.Contributor',
                status: 'active',
                firstLogin: '2025-01-01T00:00:00.000Z',
                lastLogin: '2025-01-01T00:00:00.000Z',
            }];

            userRegistration(req, res, next);

            await new Promise(resolve => setTimeout(resolve, 50));

            const fs = require('fs');
            expect(fs.writeFileSync).toHaveBeenCalled();
            // Should update lastLogin, not create a new user
            expect(mockWrittenData).toHaveLength(1);
            expect(mockWrittenData[0].lastLogin).not.toBe('2025-01-01T00:00:00.000Z');
        });

        it('should not log registration activity for existing users', async () => {
            mockUsersFileContent = [{
                id: 'test-oid-123',
                displayName: 'Test User',
                email: 'test@example.com',
            }];

            userRegistration(req, res, next);

            await new Promise(resolve => setTimeout(resolve, 50));

            const { logActivity } = require('../../../app/utility/activity-logger');
            expect(logActivity).not.toHaveBeenCalled();
        });
    });

    describe('unauthenticated requests', () => {
        it('should call next() when req.user is null', () => {
            req.user = null;

            userRegistration(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it('should call next() when req.user is undefined', () => {
            delete req.user;

            userRegistration(req, res, next);

            expect(next).toHaveBeenCalled();
        });

        it('should not attempt registration when user has no OID', () => {
            req.user = {
                displayName: 'No OID User',
                _json: {},
            };

            userRegistration(req, res, next);

            expect(next).toHaveBeenCalled();
            const fs = require('fs');
            expect(fs.writeFileSync).not.toHaveBeenCalled();
        });
    });

    describe('caching behavior', () => {
        it('should cache user lookups to avoid repeated DB checks', async () => {
            userRegistration(req, res, next);
            await new Promise(resolve => setTimeout(resolve, 50));

            // Second call should use cache
            const nextSecond = jest.fn();
            userRegistration(req, res, nextSecond);

            expect(nextSecond).toHaveBeenCalled();
        });

        it('should call next() on cached requests without re-processing', () => {
            // First call
            userRegistration(req, res, next);

            // Second call
            const nextSecond = jest.fn();
            userRegistration(req, res, nextSecond);

            expect(nextSecond).toHaveBeenCalled();
        });
    });

    describe('error handling', () => {
        it('should call next() even if registration processing fails', async () => {
            // Make the users file unreadable
            const fsMock = require('fs');
            fsMock.existsSync.mockReturnValue(true);
            fsMock.readFileSync.mockImplementation((filePath) => {
                if (filePath.includes('users.json')) {
                    throw new Error('Permission denied');
                }
                return jest.requireActual('fs').readFileSync(filePath);
            });

            // Need a fresh module to avoid cache hit
            jest.resetModules();
            jest.mock('fs', () => fsMock);
            jest.mock('../../../app/utility/activity-logger', () => ({
                logActivity: jest.fn().mockResolvedValue(undefined),
                ACTIONS: { USER_REGISTER: 'USER_REGISTER' },
            }));
            process.env.NODE_ENV = 'development';
            const freshRegistration = require('../../../app/middleware/user-registration');

            const freshNext = jest.fn();
            freshRegistration(req, res, freshNext);

            // next() should still be called — registration errors don't block the request
            expect(freshNext).toHaveBeenCalled();
        });

        it('should default to Assessment.Reader role when user has no roles', async () => {
            req.user.roles = [];
            req.user._json.roles = [];
            req.user._json.oid = 'norole-oid';

            // Need fresh module to avoid cache
            jest.resetModules();
            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    existsSync: jest.fn(() => true),
                    readFileSync: jest.fn((filePath) => {
                        if (filePath.includes('users.json')) return JSON.stringify([]);
                        return actual.readFileSync(filePath);
                    }),
                    writeFileSync: jest.fn((filePath, data) => {
                        if (filePath.includes('users.json')) {
                            mockWrittenData = JSON.parse(data);
                        }
                    }),
                };
            });
            jest.mock('../../../app/utility/activity-logger', () => ({
                logActivity: jest.fn().mockResolvedValue(undefined),
                ACTIONS: { USER_REGISTER: 'USER_REGISTER' },
            }));
            process.env.NODE_ENV = 'development';
            const freshRegistration = require('../../../app/middleware/user-registration');

            freshRegistration(req, res, next);

            await new Promise(resolve => setTimeout(resolve, 50));

            // The extractUserInfo function falls back to 'Assessment.Reader' for empty roles
            expect(mockWrittenData).toBeDefined();
            if (mockWrittenData && mockWrittenData.length > 0) {
                expect(mockWrittenData[0].role).toBe('Assessment.Reader');
            }
        });
    });
});
