const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');
const { logger, withReq } = require('../utility/logger');

// Auth endpoints derived from environment variables (set via .env or App Service config)
const tenantId = process.env.AAD_TENANT_ID || 'common';
const clientId = process.env.AAD_CLIENT_ID;

const client = jwksClient({
    jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
    cache: true,
    cacheMaxEntries: 5,
    cacheMaxAge: 600000 // 10 minutes
});

// Function to get the signing key
function getKey(header, callback) {
    client.getSigningKey(header.kid, (err, key) => {
        if (err) {
            logger.error('Error getting signing key', { error: err.message, stack: err.stack });
            return callback(err);
        }
        const signingKey = key.publicKey || key.rsaPublicKey;
        callback(null, signingKey);
    });
}

// Alternative JWT authentication middleware
function jwtAuthenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        logger.warn('No valid Authorization header', withReq(req));
        return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Accept both v1 and v2 access-token shapes. Entra app may emit
    // requestedAccessTokenVersion=2 (iss=login.microsoftonline.com/.../v2.0)
    // while older tokens use sts.windows.net. Audience may be api://{clientId}
    // or bare clientId depending on resource registration (#579).
    const audiences = clientId
        ? [`api://${clientId}`, clientId]
        : undefined;
    const issuers = [
        `https://sts.windows.net/${tenantId}/`,
        `https://login.microsoftonline.com/${tenantId}/v2.0`,
    ];

    // Verify and decode the token using env-driven config
    jwt.verify(token, getKey, {
        audience: audiences,
        issuer: issuers,
        algorithms: ['RS256']
    }, (err, decoded) => {
        if (err) {
            logger.error('Token verification failed', withReq(req, { error: err.message }));
            return res.status(401).json({ error: 'Invalid token' });
        }

        logger.info('Token verified successfully', withReq(req, { user: decoded.upn || decoded.email }));
        
        // Extract roles from token
        let userRoles = [];
        if (decoded.roles && Array.isArray(decoded.roles)) {
            userRoles = decoded.roles;
        }
        
        // Extract groups claim if present (Entra security group object IDs)
        const userGroups = (decoded.groups && Array.isArray(decoded.groups)) ? decoded.groups : [];

        // Create user object compatible with existing middleware
        req.user = {
            displayName: decoded.name || decoded.preferred_username,
            emails: [{ value: decoded.email || decoded.upn || decoded.preferred_username }],
            roles: userRoles,
            _json: {
                oid: decoded.oid,
                upn: decoded.upn,
                name: decoded.name,
                roles: userRoles,
                groups: userGroups,
                ...decoded
            }
        };
        
        logger.info('User authenticated via JWT', withReq(req, { displayName: req.user.displayName, roles: req.user.roles }));
        
        next();
    });
}

module.exports = jwtAuthenticate;
