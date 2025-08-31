// This module provides a compatible authentication middleware that works in both development and production
const passport = require('passport');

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
        // In development, just set a mock user and continue
        const mockUser = { 
            displayName: 'Local Developer',
            emails: [{ value: 'developer@example.com' }],
            _json: { oid: 'local-dev-oid' }
        };
        req.user = mockUser;
        console.log('🔐 Auth Middleware: Development mode - set mock user:', mockUser);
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
                    oid: req.user._json?.oid
                });
            } else {
                console.log('🔐 Auth Middleware: No user authenticated');
            }
            next(err);
        });
    }
};

module.exports = authenticate;
