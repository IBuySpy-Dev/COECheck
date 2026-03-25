const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');
const { logger, withReq } = require('../utility/logger');

//TODO: Move this to a centrail config file or environment variables
// Create a JWKS client for Azure AD
const client = jwksClient({
    jwksUri: `https://login.microsoftonline.com/REDACTED-TENANT-ID/discovery/v2.0/keys`,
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
    
    //TODO: Do not hardcode audience and issuer values, move to config or environment variables

    // Verify and decode the token
    jwt.verify(token, getKey, {
        audience: 'api://REDACTED-CLIENT-ID',
        issuer: 'https://sts.windows.net/REDACTED-TENANT-ID/',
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
