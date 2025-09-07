// Modern authentication configuration using MSAL.js and direct JWT validation
// This replaces the deprecated passport-azure-ad approach

const { APP_SCOPES, SCOPE_SETS } = require('./scopes');

// Log environment variables for debugging
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('AAD_CLIENT_ID:', process.env.AAD_CLIENT_ID);
console.log('AAD_TENANT_ID:', process.env.AAD_TENANT_ID);
console.log('Authentication Environment Variables:', Object.keys(process.env).filter(key => 
    key.includes('AAD_') || key.includes('TENANT_') || key.includes('AUTH_')
));

// Standard environment variable names and their fallbacks
const ENV = {
    NODE_ENV: process.env.NODE_ENV || 'development',
    AAD_CLIENT_ID: process.env.AAD_CLIENT_ID || null,
    AAD_CLIENT_SECRET: process.env.AAD_CLIENT_SECRET || null,
    AAD_TENANT_ID: process.env.AAD_TENANT_ID || process.env.TENANT_ID || 'common'
};

// App role definitions (must match Azure AD app registration)
const APP_ROLES = {
    ADMIN: 'Assessment.Admin',
    CONTRIBUTOR: 'Assessment.Contributor',
    READER: 'Assessment.Reader'
};

module.exports = function (app) {
    console.log('Setting up modern authentication (MSAL.js + JWT validation)...');
    
    // For local development, provide mock authentication middleware
    if (ENV.NODE_ENV === 'development') {
        console.log('Using mock authentication for local development');
        
        // Add middleware to simulate authenticated requests
        app.use((req, res, next) => {
            // Skip authentication for static files and health checks
            if (req.path.startsWith('/public') || 
                req.path.startsWith('/css') || 
                req.path.startsWith('/js') || 
                req.path.startsWith('/images') ||
                req.path === '/health' ||
                req.path === '/favicon.ico') {
                return next();
            }
            
            // Set a mock user with admin role for development
            if (!req.user) {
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
                console.log("🔐 Mock Auth: Set mock user with admin role for development");
            }
            next();
        });
    } else {
        console.log('Production mode: Authentication handled by JWT middleware');
        // In production, authentication is handled by the jwt-auth middleware
        // This is applied in routes that require authentication
    }

    // Export configuration for use by other modules
    app.locals.authConfig = {
        clientId: ENV.AAD_CLIENT_ID,
        tenantId: ENV.AAD_TENANT_ID,
        authority: `https://login.microsoftonline.com/${ENV.AAD_TENANT_ID}`,
        jwksUri: `https://login.microsoftonline.com/${ENV.AAD_TENANT_ID}/discovery/v2.0/keys`,
        issuer: `https://login.microsoftonline.com/${ENV.AAD_TENANT_ID}/v2.0`,
        audience: `api://${ENV.AAD_CLIENT_ID}`,
        appRoles: APP_ROLES,
        scopes: SCOPE_SETS.FRONTEND_AUTH,
        appScopes: APP_SCOPES,
        defaultScopeSet: SCOPE_SETS
    };

    console.log('🔐 Authentication setup complete:', {
        environment: ENV.NODE_ENV,
        clientId: !!ENV.AAD_CLIENT_ID,
        tenantId: !!ENV.AAD_TENANT_ID,
        authority: app.locals.authConfig.authority,
        audience: app.locals.authConfig.audience
    });
};
