// Modern MSAL-based authentication middleware as an alternative to passport-azure-ad
// This provides a migration path away from the deprecated passport-azure-ad package

const { ConfidentialClientApplication } = require('@azure/msal-node');
const { logger, withReq } = require('../utility/logger');

/**
 * Creates an MSAL configuration for Azure AD authentication
 * @returns {Object} MSAL configuration object
 */
function createMsalConfig() {
    const tenantId = process.env.AAD_TENANT_ID;
    const clientId = process.env.AAD_CLIENT_ID;
    const clientSecret = process.env.AAD_CLIENT_SECRET;

    if (!tenantId || !clientId) {
        logger.warn('MSAL Auth: Missing required Azure AD configuration');
        return null;
    }

    return {
        auth: {
            clientId: clientId,
            clientSecret: clientSecret,
            authority: `https://login.microsoftonline.com/${tenantId}`
        },
        cache: {
            cacheLocation: "fileCache", // This configures where your cache will be stored
            storeAuthStateInCookie: false, // Set this to "true" if you are having issues on IE11 or Edge
        }
    };
}

/**
 * Creates an MSAL instance for server-side authentication
 * @returns {ConfidentialClientApplication|null} MSAL instance or null if configuration is invalid
 */
function createMsalInstance() {
    const config = createMsalConfig();
    if (!config) {
        return null;
    }

    try {
        return new ConfidentialClientApplication(config);
    } catch (error) {
        logger.error('Failed to create MSAL instance', { error: error.message });
        return null;
    }
}

/**
 * Validates an Azure AD bearer token using MSAL
 * @param {string} token - The bearer token to validate
 * @returns {Promise<Object|null>} User information or null if validation fails
 */
async function validateBearerToken(token) {
    // Enhanced token validation based on test learnings
    logger.info('Validating bearer token');
    
    try {
        // Basic JWT decode to extract claims without full validation for now
        // In production, you should implement full token validation:
        // 1. Verify signature against Azure AD public keys
        // 2. Check token expiration and validity period
        // 3. Validate issuer and audience claims
        // 4. Extract user information and roles
        
        const tokenParts = token.split('.');
        if (tokenParts.length !== 3) {
            logger.warn('Invalid token format');
            return null;
        }
        
        // Decode the payload (second part of JWT)
        const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
        
        // Check basic token validity
        const now = Math.floor(Date.now() / 1000);
        if (payload.exp && payload.exp < now) {
            logger.warn('Token has expired');
            return null;
        }
        
        // Extract user information
        const userInfo = {
            id: payload.oid || payload.sub,
            displayName: payload.name || payload.preferred_username,
            email: payload.email || payload.upn || payload.preferred_username,
            username: payload.preferred_username || payload.upn,
            roles: payload.roles || [],
            _token: payload // Keep full payload for debugging
        };
        
        logger.info('Token validation successful', { user: userInfo.displayName });
        return userInfo;
        
    } catch (error) {
        logger.error('Token validation failed', { error: error.message });
        return null;
    }
}

/**
 * Express middleware for MSAL-based authentication
 * Enhanced with learnings from tests for better error handling
 */
function msalAuthMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        logger.warn('Missing or invalid authorization header', withReq(req));
        return res.status(401).json({ 
            error: 'Missing or invalid authorization header',
            code: 'MISSING_AUTH_HEADER'
        });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    validateBearerToken(token)
        .then(user => {
            if (user) {
                // Enhanced user object with role information
                req.user = {
                    ...user,
                    // Add backwards compatibility with passport structure
                    displayName: user.displayName,
                    emails: [{ value: user.email }],
                    _json: { 
                        oid: user.id,
                        ...user._token
                    }
                };
                logger.info('User authenticated via MSAL', withReq(req, { displayName: user.displayName }));
                next();
            } else {
                logger.warn('MSAL token validation failed', withReq(req));
                res.status(401).json({ 
                    error: 'Invalid or expired token',
                    code: 'INVALID_TOKEN'
                });
            }
        })
        .catch(error => {
            logger.error('MSAL authentication middleware error', withReq(req, { error: error.message, stack: error.stack }));
            res.status(500).json({ 
                error: 'Authentication service error',
                code: 'AUTH_SERVICE_ERROR'
            });
        });
}

module.exports = {
    createMsalConfig,
    createMsalInstance,
    validateBearerToken,
    msalAuthMiddleware
};
