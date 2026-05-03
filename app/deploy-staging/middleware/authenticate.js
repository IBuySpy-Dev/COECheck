// Authentication middleware that bypasses passport-azure-ad due to Azure AD metadata connectivity issues
// Uses direct JWT authentication when Bearer token is present
const jwtAuthenticate = require('./jwt-auth');
const { logger, withReq } = require('../utility/logger');

// Load configuration
const tenantId = process.env.AAD_TENANT_ID;
const clientId = process.env.AAD_CLIENT_ID;

logger.info('Auth middleware loading', { environment: process.env.NODE_ENV });
logger.info('Auth middleware config', { tenantIdConfigured: !!tenantId, clientIdConfigured: !!clientId });

// App role definitions (must match Azure AD app registration)
const APP_ROLES = {
    ADMIN: 'Assessment.Admin',
    CONTRIBUTOR: 'Assessment.Contributor',
    READER: 'Assessment.Reader'
};

// Simple middleware that bypasses authentication in development mode
const authenticate = (req, res, next) => {
    const nodeEnv = process.env.NODE_ENV;
    const isDevelopment = nodeEnv === 'development';
    
    logger.info('Auth middleware processing request', withReq(req, { nodeEnv, isDevelopment, method: req.method, url: req.url }));
    
    if (isDevelopment) {
        // In development, set a mock user with admin role for testing
        const mockUser = {
            displayName: "Local Developer",
            emails: [{ value: "dev.user@example.com" }],
            _json: {
                oid: "local-dev-oid",
                upn: "dev.user@example.com",
                name: "Local Developer",
                roles: [APP_ROLES.ADMIN], // Give admin access in development
            },
            roles: [APP_ROLES.ADMIN],
        };
        req.user = mockUser;
        logger.info('Development mode - set mock user', withReq(req, { role: 'admin' }));
        return next();
    } else {
        // In production, use direct JWT validation to bypass Azure AD metadata issues
        logger.info('Production mode - checking for Bearer token', withReq(req));
        
        // If there's a Bearer token, go directly to JWT validation to bypass Azure AD metadata issues
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
            logger.info('Bearer token found, using JWT validation', withReq(req));
            return jwtAuthenticate(req, res, next);
        } else {
            // No Bearer token, return 401
            logger.warn('No Bearer token found', withReq(req));
            return res.status(401).json({ error: 'Authorization header required' });
        }
    }
};

module.exports = authenticate;
