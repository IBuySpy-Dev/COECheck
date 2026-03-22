/**
 * Tests for authenticate middleware
 * Validates dev-mode bypass and production JWT delegation.
 */

describe('authenticate middleware', () => {
    let authenticate;
    let req, res, next;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        jest.resetModules();

        req = {
            url: '/api/test',
            method: 'GET',
            get: jest.fn(() => 'test-agent'),
            headers: {},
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

    describe('development mode', () => {
        beforeEach(() => {
            process.env.NODE_ENV = 'development';
            authenticate = require('../../../app/middleware/authenticate');
        });

        it('should set a mock user with admin role and call next()', () => {
            authenticate(req, res, next);

            expect(next).toHaveBeenCalled();
            expect(req.user).toBeDefined();
            expect(req.user.displayName).toBe('Local Developer');
            expect(req.user.roles).toContain('Assessment.Admin');
        });

        it('should set mock user regardless of authorization header', () => {
            req.headers.authorization = 'Bearer some-token';

            authenticate(req, res, next);

            expect(next).toHaveBeenCalled();
            expect(req.user.displayName).toBe('Local Developer');
        });

        it('should set mock user with proper email structure', () => {
            authenticate(req, res, next);

            expect(req.user.emails).toEqual([{ value: 'dev.user@example.com' }]);
            expect(req.user._json.oid).toBe('local-dev-oid');
            expect(req.user._json.upn).toBe('dev.user@example.com');
        });
    });

    describe('production mode', () => {
        beforeEach(() => {
            // Mock jwt-auth to avoid real JWT verification
            jest.mock('../../../app/middleware/jwt-auth', () => {
                return jest.fn((req, res, next) => next());
            });

            process.env.NODE_ENV = 'production';
            authenticate = require('../../../app/middleware/authenticate');
        });

        it('should delegate to jwt-auth when Bearer token is present', () => {
            const jwtAuth = require('../../../app/middleware/jwt-auth');
            req.headers.authorization = 'Bearer valid-token-here';

            authenticate(req, res, next);

            expect(jwtAuth).toHaveBeenCalledWith(req, res, next);
        });

        it('should return 401 when no authorization header is present', () => {
            authenticate(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith({ error: 'Authorization header required' });
        });

        it('should return 401 when authorization header is not Bearer', () => {
            req.headers.authorization = 'Basic dXNlcjpwYXNz';

            authenticate(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return 401 when authorization header is empty', () => {
            req.headers.authorization = '';

            authenticate(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(401);
        });
    });

    describe('production-local mode', () => {
        beforeEach(() => {
            jest.mock('../../../app/middleware/jwt-auth', () => {
                return jest.fn((req, res, next) => next());
            });

            process.env.NODE_ENV = 'production-local';
            authenticate = require('../../../app/middleware/authenticate');
        });

        it('should behave like production (require Bearer token)', () => {
            authenticate(req, res, next);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should delegate to jwt-auth with Bearer token', () => {
            const jwtAuth = require('../../../app/middleware/jwt-auth');
            req.headers.authorization = 'Bearer a-token';

            authenticate(req, res, next);

            expect(jwtAuth).toHaveBeenCalled();
        });
    });
});
