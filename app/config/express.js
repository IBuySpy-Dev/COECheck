var morgan = require('morgan');
var bodyParser = require('body-parser');
var favicon = require('serve-favicon');
var path = require('path');
var fs = require('fs');
const { logger, requestIdMiddleware } = require('../utility/logger');

module.exports = function (app, express) {

    // Force HTTPS in production
    if (process.env.NODE_ENV === 'production') {
        app.use((req, res, next) => {
            if (req.headers['x-forwarded-proto'] !== 'https' && !req.headers.host.includes('localhost')) {
                return res.redirect('https://' + req.headers.host + req.url);
            }
            next();
        });
    }

    // Attach request correlation id
    app.use(requestIdMiddleware);

    // Response-time tracking — logs slow API requests (>2s) as warnings
    app.use((req, res, next) => {
        const start = process.hrtime.bigint();
        res.on('finish', () => {
            const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
            if (durationMs > 2000 && req.path.startsWith('/api')) {
                logger.warn('Slow API response', {
                    correlationId: req.correlationId,
                    method: req.method,
                    url: req.originalUrl,
                    statusCode: res.statusCode,
                    durationMs: Math.round(durationMs),
                });
            }
        });
        next();
    });

    // Structured request logging (morgan -> winston)
    app.use(morgan('combined', {
        stream: {
            write: (message) => logger.info(message.trim())
        }
    }));
    app.use(bodyParser.urlencoded({ extended: false }));
    app.use(bodyParser.json());
    
    // Add no-cache headers for JavaScript files in development
    if (process.env.NODE_ENV === 'development') {
        app.use((req, res, next) => {
            if (req.url.endsWith('.js') || req.url.endsWith('.html')) {
                res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
                res.setHeader('Pragma', 'no-cache');
                res.setHeader('Expires', '0');
            }
            next();
        });
    }
    
    // Serve React frontend build
    var reactBuildPath = path.join(__dirname, '../client/dist');
    if (fs.existsSync(reactBuildPath)) {
        console.log('📦 Serving React frontend from client/dist/');
        app.use(express.static(reactBuildPath));
    }

    // Serve static assets (favicon, images)
    app.use(express.static(path.join(__dirname, '../public')));
    app.use(favicon(path.join(__dirname, '../public/favicon.ico')));

    // Add security headers
    app.use((req, res, next) => {
        // HSTS (HTTP Strict Transport Security) header
        if (process.env.NODE_ENV === 'production') {
            res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }
        
        // Content Security Policy
        const cspPolicy = [
            "default-src 'self'",
            "script-src 'self' https://code.jquery.com https://cdn.jsdelivr.net https://ajax.googleapis.com https://alcdn.msauth.net https://alcdn.msftauth.net",
            // 'unsafe-inline' required for MUI/Emotion runtime style injection (nonce migration tracked separately)
            "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://fonts.googleapis.com",
            "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
            "img-src 'self' data: https:",
            // Allow MSAL popup/iframe flows and token refresh frames
            "frame-src 'self' https://*.microsoftonline.com https://login.microsoftonline.com https://alcdn.msauth.net https://alcdn.msftauth.net",
            "connect-src 'self' https://dc.services.visualstudio.com https://*.in.applicationinsights.azure.com https://*.applicationinsights.azure.com https://*.microsoftonline.com https://login.microsoftonline.com",
            "frame-ancestors 'none'",
            "base-uri 'self'"
        ].join('; ');
        
        res.setHeader('Content-Security-Policy', cspPolicy);
        
        // Other security headers
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('X-XSS-Protection', '1; mode=block');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
        next();
    });

};