// This module provides a compatible authentication middleware that works in both development and production
const passport = require('passport');

// Simple middleware that bypasses authentication in development mode
const authenticate = (req, res, next) => {
    if (process.env.NODE_ENV === 'development') {
        // In development, just set a mock user and continue
        req.user = { 
            displayName: 'Local Developer',
            emails: [{ value: 'developer@example.com' }],
            _json: { oid: 'local-dev-oid' }
        };
        return next();
    } else {
        // In production, use actual bearer authentication
        return passport.authenticate('oauth-bearer', { session: false })(req, res, next);
    }
};

module.exports = authenticate;
