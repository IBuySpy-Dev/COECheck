// Modern MSAL-based authentication middleware as an alternative to passport-azure-ad
// This provides a migration path away from the deprecated passport-azure-ad package

const { ConfidentialClientApplication } = require('@azure/msal-node');

/**
 * Creates an MSAL configuration for Azure AD authentication
 * @returns {Object} MSAL configuration object
 */
function createMsalConfig() {
    const tenantId = process.env.AAD_TENANT_ID;
    const clientId = process.env.AAD_CLIENT_ID;
    const clientSecret = process.env.AAD_CLIENT_SECRET;

    if (!tenantId || !clientId) {
        console.warn('⚠️  MSAL Auth: Missing required Azure AD configuration');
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
        console.error('❌ MSAL Auth: Failed to create MSAL instance:', error.message);
        return null;
    }
}

/**
 * Validates an Azure AD bearer token using MSAL
 * @param {string} token - The bearer token to validate
 * @returns {Promise<Object|null>} User information or null if validation fails
 */
async function validateBearerToken(token) {
    // This is a placeholder for MSAL token validation
    // In a full implementation, you would:
    // 1. Decode the JWT token
    // 2. Validate the signature against Azure AD public keys
    // 3. Check token expiration and issuer
    // 4. Extract user claims and roles
    
    console.log('🔐 MSAL Auth: Token validation not yet implemented');
    return null;
}

/**
 * Express middleware for MSAL-based authentication
 * This is intended as a future replacement for passport-azure-ad
 */
function msalAuthMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    validateBearerToken(token)
        .then(user => {
            if (user) {
                req.user = user;
                next();
            } else {
                res.status(401).json({ error: 'Invalid token' });
            }
        })
        .catch(error => {
            console.error('❌ MSAL Auth: Token validation failed:', error);
            res.status(401).json({ error: 'Authentication failed' });
        });
}

module.exports = {
    createMsalConfig,
    createMsalInstance,
    validateBearerToken,
    msalAuthMiddleware
};
