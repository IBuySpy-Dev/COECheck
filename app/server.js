// Load Environment Variables from .env file
const path = require('path');
const fs = require('fs');

// Check if .env file exists
const envPath = path.resolve(__dirname, '.env');
if (fs.existsSync(envPath)) {
    console.log(`Loading environment variables from ${envPath}`);
    require('dotenv').config({ path: envPath });
} else {
    console.warn(`Warning: .env file not found at ${envPath}`);
    // Try to load from parent directory
    const parentEnvPath = path.resolve(__dirname, '../.env');
    if (fs.existsSync(parentEnvPath)) {
        console.log(`Loading environment variables from ${parentEnvPath}`);
        require('dotenv').config({ path: parentEnvPath });
    } else {
        console.warn(`Warning: .env file not found at ${parentEnvPath} either`);
    }
}

// Do not force development in production environments; honor the platform setting
if (!process.env.NODE_ENV) {
    console.log('NODE_ENV not set; leaving unset to allow platform defaults');
}

console.log('Environment variables loaded from .env file');
console.log('PORT:', process.env.PORT);
console.log('NODE_ENV:', process.env.NODE_ENV);

// Load Packages
var express = require('express');

// Setup data connections
var data = require('./config/data');

// Setup Express
var app = express();

// Configure Express
require('./config/express')(app, express);

// Configure authentication with Passport
require('./config/auth')(app);

// Add health check endpoint early so it isn't shadowed by 404 handlers in routes
app.get('/health', function(req, res) {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// Apply rate limiting to API routes (after health check, before route handlers)
const { apiLimiter } = require('./middleware/rate-limiter');
app.use('/api/', apiLimiter);

// Configure routes
require('./config/routes')(app);

// Set up routes, each using Azure AD bearer auth
app.use(express.Router());

// Configure Application Insights
require('./config/appInsights')(app);

// Final error handler (after routes)
const { logger } = require('./utility/logger');
app.use((err, req, res, next) => {
    logger.error('Unhandled error', {
        correlationId: req && req.correlationId,
        method: req && req.method,
        url: req && req.originalUrl,
        message: err && err.message,
        stack: err && err.stack
    });
    res.status(500).json({ error: 'Internal Server Error', requestId: req && req.correlationId });
});

// Start Server  
var port = process.env.PORT || 8090; // Use port 8090 to avoid firewall issues

// Check if we have local SSL certificates for development HTTPS
var httpsOptions = null;
try {
    if (process.env.NODE_ENV === 'development') {
        const certPath = path.join(__dirname, 'ssl');
        if (fs.existsSync(path.join(certPath, 'server.key')) && fs.existsSync(path.join(certPath, 'server.crt'))) {
            httpsOptions = {
                key: fs.readFileSync(path.join(certPath, 'server.key')),
                cert: fs.readFileSync(path.join(certPath, 'server.crt'))
            };
            console.log('Found SSL certificates for local HTTPS');
        }
    }
} catch (error) {
    console.log('No SSL certificates found for local development, using HTTP');
}

var server;
if (httpsOptions) {
    // Start with HTTPS if we have certificates
    var https = require('https');
    server = https.createServer(httpsOptions, app).listen(port, function() {
        console.log('COECheck app listening with HTTPS on port', port);
    });
} else {
    // Otherwise use HTTP (for development or when behind a load balancer that terminates SSL)
    server = app.listen(port, '127.0.0.1', function () {
        console.log('COECheck app listening with HTTP on 127.0.0.1:' + port);
    });
}
