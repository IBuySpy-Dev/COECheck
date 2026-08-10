/**
 * Tests for jwt-auth middleware
 * Validates JWT token extraction, verification, and user object creation.
 */

// Mock jsonwebtoken before requiring the module
const mockVerify = jest.fn();
jest.mock('jsonwebtoken', () => ({
    verify: mockVerify,
}));

// Mock jwks-rsa so the module loads without network calls
jest.mock('jwks-rsa', () => {
    return jest.fn(() => ({
        getSigningKey: jest.fn(),
    }));
});

describe('jwt-auth middleware', () => {
    let jwtAuthenticate;
    let req, res, next;

    beforeEach(() => {
        jest.clearAllMocks();

        jwtAuthenticate = require('../../../app/middleware/jwt-auth');

        req = {
            headers: {},
        };

        res = {
            status: jest.fn(() => res),
            json: jest.fn(() => res),
        };

        next = jest.fn();
    });

    it('should return 401 when no authorization header is present', () => {
        jwtAuthenticate(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ error: 'No token provided' });
        expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when authorization header is not Bearer', () => {
        req.headers.authorization = 'Basic dXNlcjpwYXNz';

        jwtAuthenticate(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when token verification fails', () => {
        req.headers.authorization = 'Bearer invalid-token';

        // Simulate jwt.verify calling back with an error
        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(new Error('jwt expired'), null);
        });

        jwtAuthenticate(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ error: 'Invalid token' });
        expect(next).not.toHaveBeenCalled();
    });

    it('should call next() and set req.user on successful verification', () => {
        req.headers.authorization = 'Bearer valid-token';

        const decodedToken = {
            oid: 'user-oid-123',
            upn: 'user@example.com',
            name: 'Test User',
            email: 'user@example.com',
            preferred_username: 'user@example.com',
            roles: ['Assessment.Admin', 'Assessment.Contributor'],
            groups: ['group-id-1'],
        };

        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(null, decodedToken);
        });

        jwtAuthenticate(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user).toBeDefined();
        expect(req.user.displayName).toBe('Test User');
        expect(req.user.emails).toEqual([{ value: 'user@example.com' }]);
        expect(req.user.roles).toEqual(['Assessment.Admin', 'Assessment.Contributor']);
        expect(req.user._json.oid).toBe('user-oid-123');
        expect(req.user._json.groups).toEqual(['group-id-1']);
    });

    it('should use preferred_username when name is not present', () => {
        req.headers.authorization = 'Bearer valid-token';

        const decodedToken = {
            oid: 'user-oid-456',
            preferred_username: 'fallback@example.com',
            roles: [],
        };

        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(null, decodedToken);
        });

        jwtAuthenticate(req, res, next);

        expect(req.user.displayName).toBe('fallback@example.com');
    });

    it('should default to empty roles array when token has no roles', () => {
        req.headers.authorization = 'Bearer valid-token';

        const decodedToken = {
            oid: 'user-oid-789',
            upn: 'noroles@example.com',
            name: 'No Roles User',
        };

        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(null, decodedToken);
        });

        jwtAuthenticate(req, res, next);

        expect(req.user.roles).toEqual([]);
    });

    it('should default to empty groups when token has no groups claim', () => {
        req.headers.authorization = 'Bearer valid-token';

        const decodedToken = {
            oid: 'user-oid',
            upn: 'user@example.com',
            name: 'User',
            roles: [],
        };

        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(null, decodedToken);
        });

        jwtAuthenticate(req, res, next);

        expect(req.user._json.groups).toEqual([]);
    });

    it('should spread decoded token into _json', () => {
        req.headers.authorization = 'Bearer valid-token';

        const decodedToken = {
            oid: 'user-oid',
            upn: 'user@example.com',
            name: 'User',
            roles: [],
            customClaim: 'custom-value',
        };

        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(null, decodedToken);
        });

        jwtAuthenticate(req, res, next);

        expect(req.user._json.customClaim).toBe('custom-value');
    });

    it('should pass correct verification options to jwt.verify', () => {
        req.headers.authorization = 'Bearer my-token';

        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(new Error('test'), null);
        });

        jwtAuthenticate(req, res, next);

        expect(mockVerify).toHaveBeenCalledWith(
            'my-token',
            expect.any(Function),
            expect.objectContaining({
                algorithms: ['RS256'],
            }),
            expect.any(Function)
        );
    });

    it('should strip "Bearer " prefix correctly', () => {
        req.headers.authorization = 'Bearer   token-with-spaces';

        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(new Error('fail'), null);
        });

        jwtAuthenticate(req, res, next);

        // The token extracted should be '  token-with-spaces' (only first 7 chars removed)
        const passedToken = mockVerify.mock.calls[0][0];
        expect(passedToken).toBe('  token-with-spaces');
    });

    it('should accept both v1 and v2 issuers and api:// + bare clientId audiences', () => {
        const previousClientId = process.env.AAD_CLIENT_ID;
        const previousTenantId = process.env.AAD_TENANT_ID;
        process.env.AAD_CLIENT_ID = 'test-client-id';
        process.env.AAD_TENANT_ID = 'test-tenant-id';

        jest.resetModules();
        mockVerify.mockClear();
        const freshJwtAuth = require('../../../app/middleware/jwt-auth');

        req.headers.authorization = 'Bearer my-token';
        mockVerify.mockImplementation((token, getKey, options, callback) => {
            callback(new Error('test'), null);
        });

        freshJwtAuth(req, res, next);

        expect(mockVerify).toHaveBeenCalledWith(
            'my-token',
            expect.any(Function),
            expect.objectContaining({
                algorithms: ['RS256'],
                audience: ['api://test-client-id', 'test-client-id'],
                issuer: [
                    'https://sts.windows.net/test-tenant-id/',
                    'https://login.microsoftonline.com/test-tenant-id/v2.0',
                ],
            }),
            expect.any(Function)
        );

        if (previousClientId === undefined) {
            delete process.env.AAD_CLIENT_ID;
        } else {
            process.env.AAD_CLIENT_ID = previousClientId;
        }
        if (previousTenantId === undefined) {
            delete process.env.AAD_TENANT_ID;
        } else {
            process.env.AAD_TENANT_ID = previousTenantId;
        }
        jest.resetModules();
    });
});