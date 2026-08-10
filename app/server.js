// Load Environment Variables from .env file based on NODE_ENV
const path = require('path');
const fs = require('fs');

// Determine which .env file to load based on NODE_ENV
const nodeEnv = process.env.NODE_ENV || 'development';
let envFileName = '.env';
if (nodeEnv !== 'development') {
    envFileName = `.env.${nodeEnv}`;
}

// Check if environment-specific .env file exists
const envPath = path.resolve(__dirname, envFileName);
if (fs.existsSync(envPath)) {
    console.log(`Loading environment variables from ${envPath}`);
    require('dotenv').config({ path: envPath });
} else {
    // Fallback to generic .env
    const fallbackEnvPath = path.resolve(__dirname, '.env');
    if (fs.existsSync(fallbackEnvPath)) {
        console.log(`Fallback: Loading environment variables from ${fallbackEnvPath}`);
        require('dotenv').config({ path: fallbackEnvPath });
    } else {
        console.warn(`Warning: No .env file found (tried ${envPath} and ${fallbackEnvPath})`);
    }
}

// Do not force development in production environments; honor the platform setting
if (!process.env.NODE_ENV) {
    console.log('NODE_ENV not set; leaving unset to allow platform defaults');
}

console.log('Environment variables loaded from .env file');
console.log('PORT:', process.env.PORT);
console.log('NODE_ENV:', process.env.NODE_ENV);

// Initialize Application Insights EARLY — before Express, auth, or routes
// so that startup errors and all requests are captured
require('./config/appInsights')();

// Load Packages
console.log('[STARTUP] Loading express...');
var express = require('express');
console.log('[STARTUP] Express loaded');

// Setup data connections
console.log('[STARTUP] Setting up data connections...');
var data = require('./config/data');
console.log('[STARTUP] Data connections ready');

// Setup Express
var app = express();

// Configure Express
require('./config/express')(app, express);

// Configure authentication with MSAL.js and JWT validation
require('./config/auth')(app);

// Add health check endpoint early so it isn't shadowed by 404 handlers in routes
app.get('/health', async function(req, res) {
    const health = {
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        checks: {
            auth: { status: 'OK' },
            database: { status: 'OK' },
            dependencies: { status: 'OK' }
        }
    };

    let overallStatus = 200;

    // Check AAD configuration
    try {
        const authConfig = app.locals.authConfig;
        if (!authConfig || !authConfig.clientId || !authConfig.tenantId) {
            health.checks.auth = { 
                status: 'ERROR', 
                message: 'Missing AAD configuration' 
            };
            overallStatus = 503;
        } else {
            health.checks.auth = { 
                status: 'OK', 
                clientId: !!authConfig.clientId,
                tenantId: !!authConfig.tenantId,
                authority: authConfig.authority
            };
        }
    } catch (error) {
        health.checks.auth = { 
            status: 'ERROR', 
            message: 'Auth configuration error',
            error: error.message 
        };
        overallStatus = 503;
    }

    // Check Cosmos DB connectivity with timeout protection
    // Fix for #261: Skip Cosmos check on /health to prevent AAD credential acquisition hang
    // The Cosmos client is lazy-initialized on first API request; /health should not block on it
    try {
        health.checks.database = { 
            status: 'PENDING', 
            type: 'Cosmos DB',
            message: 'Lazy-initialized on first request'
        };
    } catch (error) {
        health.checks.database = { 
            status: 'ERROR', 
            message: 'Database configuration error',
            error: error.message 
        };
        overallStatus = 503;
    }

    // Check critical dependencies
    try {
        require('@azure/msal-node');
        require('jsonwebtoken');
        require('jwks-rsa');
        health.checks.dependencies = { 
            status: 'OK', 
            message: 'All critical modules available'
        };
    } catch (error) {
        health.checks.dependencies = { 
            status: 'ERROR', 
            message: 'Missing critical dependencies',
            error: error.message 
        };
        overallStatus = 503;
    }

    // Application Insights readiness (boolean only — never emit secrets)
    try {
        const {
            isAppInsightsConfigured,
            resolveCloudRoleName,
        } = require('./config/appInsights');
        const configured = isAppInsightsConfigured();
        health.checks.appInsights = {
            status: configured ? 'OK' : 'SKIPPED',
            configured,
            cloudRole: configured ? resolveCloudRoleName() : null
        };
    } catch (error) {
        health.checks.appInsights = {
            status: 'ERROR',
            configured: false,
            message: 'App Insights check failed'
        };
    }

    // Set overall status based on checks
    if (overallStatus !== 200) {
        health.status = 'DEGRADED';
    }

    res.status(overallStatus).json(health);
});

// Configure routes
require('./config/routes')(app);

// Set up routes, each using Azure AD bearer auth
app.use(express.Router());

// SPA fallback — send React index.html for any non-API route.
// Express 5 / path-to-regexp v8 reject bare '*' (Missing parameter name).
// Use a named wildcard path group instead.
const reactBuildPath = path.join(__dirname, 'client', 'dist');
if (fs.existsSync(reactBuildPath)) {
  app.get('/{*path}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/health')) {
      return next();
    }
    res.sendFile(path.join(reactBuildPath, 'index.html'));
  });
}

// Final error handlers (after routes)
const { logger } = require('./utility/logger');
const { rateLimitErrorHandler } = require('./middleware/rate-limit-handler');

// Rate limit error handler (must come before generic error handler)
app.use(rateLimitErrorHandler);

// Generic error handler (catches all other errors)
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
var port = process.env.PORT || 3001;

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
const host = process.env.HOST || '0.0.0.0';
if (httpsOptions) {
    var https = require('https');
    server = https.createServer(httpsOptions, app).listen(port, host, function() {
        logStartupDiagnostics('HTTPS', port, host);
    });
} else {
    server = app.listen(port, host, function () {
        logStartupDiagnostics('HTTP', port, host);
    });
}

// ── Startup diagnostics ────────────────────────────────────────────────────
function logStartupDiagnostics(protocol, port, host) {
    const { logger } = require('./utility/logger');
    const startupMsg = `Server started on ${protocol}://${host || 'localhost'}:${port} (NODE_ENV: ${process.env.NODE_ENV || 'not set'})`;
    console.log('✓ ' + startupMsg); // Log to stdout immediately for container visibility
    logger.info('Server started', {
        protocol,
        port,
        host: host || 'localhost',
        nodeVersion: process.version,
        nodeEnv: process.env.NODE_ENV || 'not set',
        pid: process.pid,
        memoryMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
        appInsights: !!(process.env.APPLICATIONINSIGHTS_CONNECTION_STRING || process.env.APPINSIGHTS_INSTRUMENTATIONKEY),
    });
}

// ── Process crash handlers ─────────────────────────────────────────────────
const { logger: processLogger } = require('./utility/logger');

process.on('uncaughtException', (err) => {
    processLogger.error('Uncaught exception — process will exit', {
        message: err.message,
        stack: err.stack,
        error: err,
    });
    // Flush logs and exit
    setTimeout(() => process.exit(1), 1000);
});

process.on('unhandledRejection', (reason, promise) => {
    processLogger.warn('Unhandled promise rejection', {
        reason: reason instanceof Error ? reason.message : String(reason),
        stack: reason instanceof Error ? reason.stack : undefined,
    });
});

process.on('SIGTERM', () => {
    processLogger.info('SIGTERM received — starting graceful shutdown');
    server.close(() => {
        processLogger.info('HTTP server closed');
        process.exit(0);
    });
    // Force exit if connections don't drain
    const shutdownMs = parseInt(process.env.GRACEFUL_SHUTDOWN_MS) || 10000;
    setTimeout(() => {
        processLogger.warn('Graceful shutdown timed out — forcing exit');
        process.exit(1);
    }, shutdownMs);
});
