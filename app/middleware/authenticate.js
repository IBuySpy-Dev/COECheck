// Authentication middleware that bypasses passport-azure-ad due to Azure AD metadata connectivity issues
// Uses direct JWT authentication when Bearer token is present
const jwtAuthenticate = require('./jwt-auth');

// Load configuration
const tenantId = process.env.AAD_TENANT_ID;
const clientId = process.env.AAD_CLIENT_ID;

console.log('🔐 Auth middleware loading with environment:', process.env.NODE_ENV);
console.log('🔐 Tenant ID configured:', !!tenantId);
console.log('🔐 Client ID configured:', !!clientId);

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
    
    console.log('🔐 Auth Middleware:', {
        nodeEnv: nodeEnv,
        isDevelopment: isDevelopment,
        url: req.url,
        method: req.method,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
    });
    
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
        console.log("🔐 Auth Middleware: Development mode - set mock user with admin role:", mockUser);
        return next();
    } else {
        // In production, use direct JWT validation to bypass Azure AD metadata issues
        console.log('🔐 Auth Middleware: Production mode - checking for Bearer token');
        console.log('🔐 Auth Middleware: Authorization header present:', !!req.headers.authorization);
        console.log('🔐 Auth Middleware: Authorization header format:', req.headers.authorization ? req.headers.authorization.substring(0, 20) + '...' : 'None');
        
        // If there's a Bearer token, go directly to JWT validation to bypass Azure AD metadata issues
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
            console.log('🔐 Auth Middleware: Bearer token found - using direct JWT validation');
            return jwtAuthenticate(req, res, next);
        } else {
            // No Bearer token, return 401
            console.log('🔐 Auth Middleware: No Bearer token found, returning 401');
            return res.status(401).json({ error: 'Authorization header required' });
        }
    }
};

module.exports = authenticate;
