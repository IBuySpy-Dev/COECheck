var passport = require('passport');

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

module.exports = function (app) {
    console.log('Setting up authentication...');
    
    // Load passport and configure it to use Azure AD Bearer auth
    app.use(passport.initialize());
    
    // Create a Strategy constructor
    function MockStrategy(options, verify) {
        this.name = 'oauth-bearer';
        this.options = options || {};
        this.verify = verify;
    }
    
    // Implement authenticate method required by Passport
    MockStrategy.prototype.authenticate = function(req) {
        const user = { 
            displayName: 'Local Developer',
            emails: [{ value: 'developer@example.com' }],
            _json: { oid: 'local-dev-oid' }
        };
        this.success(user);
    };
    
    // For local development, provide a bypass
    if (ENV.NODE_ENV === 'development') {
        console.log('Using mock authentication for local development');
        
        // Register our mock strategy
        passport.use('oauth-bearer', new MockStrategy());
        
        // Also add middleware to simulate authenticated requests for non-passport routes
        app.use((req, res, next) => {
            if (!req.user) {
                req.user = { 
                    displayName: 'Local Developer',
                    emails: [{ value: 'developer@example.com' }],
                    _json: { oid: 'local-dev-oid' }
                };
            }
            next();
        });
        return;
    }

    console.log('Using Azure AD authentication');
    
    // For production, use Azure AD
    // Load Configuration
    var config = {
        // The app id from the registration portal
        clientID: ENV.AAD_CLIENT_ID,
        clientSecret: ENV.AAD_CLIENT_SECRET,
        tenantID: ENV.AAD_TENANT_ID,
        audience: ENV.AAD_CLIENT_ID,
        // Passport will use this URL to fetch the token validation information from Azure AD
        identityMetadata: `https://login.microsoftonline.com/${ENV.AAD_TENANT_ID}/v2.0/.well-known/openid-configuration`
    };
    
    // Pull in the Azure AD bearer passport strategy
    var OIDCBearerStrategy = require('passport-azure-ad').BearerStrategy;

    // Check if AAD_CLIENT_ID is available
    if (!ENV.AAD_CLIENT_ID) {
        console.warn('WARNING: AAD_CLIENT_ID environment variable is not set. Authentication will not work properly.');
        console.warn('Using a placeholder value for development.');
        config.clientID = 'placeholder-client-id';
        config.audience = 'placeholder-client-id';
    }
    
    try {
        // Important: The first parameter 'oauth-bearer' is the name used in the routes
        passport.use('oauth-bearer', new OIDCBearerStrategy({
            identityMetadata: config.identityMetadata,
            audience: config.audience,
            clientID: config.clientID,
            validateIssuer: false,
            loggingLevel: 'info',
            passReqToCallback: true
        }, function (req, token, done) {
            // You could do additional validation here if needed
            return done(null, token, null);
        }));
        console.log('Successfully registered oauth-bearer strategy');
    } catch (error) {
        console.error('Error initializing OIDCBearerStrategy:', error.message);
        // Provide a mock strategy for development
        console.warn('Using a mock authentication strategy instead');
        
        // Register a mock strategy to handle auth requests
        passport.use('oauth-bearer', function(req, done) {
            const mockUser = { 
                displayName: 'Mock User (Auth Error)',
                emails: [{ value: 'mock@example.com' }],
                _json: { oid: 'mock-oid' }
            };
            return done(null, mockUser);
        });
        
        // Also add a middleware to simulate authenticated requests for non-passport routes
        app.use((req, res, next) => {
            if (!req.user) {
                req.user = { 
                    displayName: 'Mock User (Auth Error)',
                    emails: [{ value: 'mock@example.com' }],
                    _json: { oid: 'mock-oid' }
                };
            }
            next();
        });
    }
};