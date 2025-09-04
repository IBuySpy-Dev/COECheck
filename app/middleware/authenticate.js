// This module provides a compatible authentication middleware that works in both development and production
const passport = require('passport');
const BearerStrategy = require('passport-azure-ad').BearerStrategy;
const { logger } = require('../utility/logger');

// Load configuration
const tenantId = process.env.AAD_TENANT_ID;
const clientId = process.env.AAD_CLIENT_ID;

logger.info('Auth middleware loading', {
    environment: process.env.NODE_ENV,
    hasTenantId: !!tenantId,
    hasClientId: !!clientId
});

// App role definitions (must match Azure AD app registration)
const APP_ROLES = {
    ADMIN: 'Assessment.Admin',
    CONTRIBUTOR: 'Assessment.Contributor',
    READER: 'Assessment.Reader'
};

// Configure Azure AD Bearer Strategy for production
if (process.env.NODE_ENV === 'production' && tenantId && clientId) {
    logger.info('Configuring OAuth Bearer strategy for production');
    
    const options = {
        identityMetadata: `https://login.microsoftonline.com/${tenantId}/v2.0/.well-known/openid_configuration`,
        clientID: clientId,
        audience: clientId,
        issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
        validateIssuer: true,
        passReqToCallback: false,
        loggingLevel: 'warn'
    };

    passport.use('oauth-bearer', new BearerStrategy(options, (token, done) => {
        logger.info('Bearer strategy: token received', {
            upn: token.upn || token.preferred_username
        });
        
        // Extract app roles from token
        const userRoles = extractUserRoles(token);
        
        console.log('🔐 User roles extracted:', {
            user: token.upn || token.preferred_username,
            roles: userRoles,
            hasAdminRole: userRoles.includes(APP_ROLES.ADMIN),
            hasContributorRole: userRoles.includes(APP_ROLES.CONTRIBUTOR),
            hasReaderRole: userRoles.includes(APP_ROLES.READER)
        });
        
        // Create user object compatible with existing code structure
        const user = {
            displayName: token.name,
            emails: [{ value: token.upn || token.preferred_username }],
            _json: { 
                oid: token.oid,
                upn: token.upn || token.preferred_username,
                name: token.name,
                roles: userRoles
            },
            // Add roles directly to user object for easy access
            roles: userRoles
        };
        
        return done(null, user);
    }));
}

/**
 * Extract and validate user roles from JWT token
 */
function extractUserRoles(token) {
    let roles = [];
    
    console.log('🔐 Extracting roles from token:', {
        hasRoles: !!token.roles,
        rolesType: typeof token.roles,
        rolesLength: Array.isArray(token.roles) ? token.roles.length : 'N/A',
        hasExtensionRoles: !!token.extension_roles,
        hasWids: !!token.wids
    });
    
    // Check for roles in different possible claim locations
    if (token.roles && Array.isArray(token.roles)) {
        roles = token.roles;
        console.log('🔐 Found roles in token.roles:', roles);
    } else if (token.extension_roles && Array.isArray(token.extension_roles)) {
        roles = token.extension_roles;
        console.log('🔐 Found roles in token.extension_roles:', roles);
    } else if (token.wids && Array.isArray(token.wids)) {
        // Directory role IDs - map to app roles if needed
        roles = token.wids;
        console.log('🔐 Found roles in token.wids:', roles);
    }
    
    // Filter to only include our app roles
    const validRoles = roles.filter(role => 
        Object.values(APP_ROLES).includes(role)
    );
    
    console.log('🔐 Valid app roles after filtering:', validRoles);
    
    // If no valid app roles found, assign default reader role
    if (validRoles.length === 0) {
        console.log('🔐 No valid app roles found in token, assigning default reader role');
        return [APP_ROLES.READER];
    }
    
    return validRoles;
}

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
            displayName: 'Local Developer',
            emails: [{ value: 'dev.user@example.com' }],
            _json: { 
                oid: 'local-dev-oid',
                upn: 'dev.user@example.com',
                name: 'Local Developer',
                roles: [APP_ROLES.ADMIN] // Give admin access in development
            },
            roles: [APP_ROLES.ADMIN]
        };
        req.user = mockUser;
        console.log('🔐 Auth Middleware: Development mode - set mock user with admin role:', mockUser);
        return next();
    } else {
        // In production, use actual bearer authentication
        console.log('🔐 Auth Middleware: Production mode - using passport OAuth bearer');
        return passport.authenticate('oauth-bearer', { session: false })(req, res, (err) => {
            if (err) {
                console.error('🔐 Auth Middleware: Passport authentication error:', err);
            } else if (req.user) {
                console.log('🔐 Auth Middleware: Authentication successful for user:', {
                    displayName: req.user.displayName,
                    emails: req.user.emails,
                    oid: req.user._json?.oid,
                    roles: req.user.roles
                });
            } else {
                console.log('🔐 Auth Middleware: No user authenticated');
            }
            next(err);
        });
    }
};

module.exports = authenticate;
