var morgan = require('morgan');
var bodyParser = require('body-parser');
var favicon = require('serve-favicon');
var path = require('path');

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

    app.use(morgan('combined'));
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
            "script-src 'self' https://code.jquery.com https://cdn.jsdelivr.net https://ajax.googleapis.com https://alcdn.msauth.net",
            "style-src 'self' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com",
            "img-src 'self' data: https:",
            "connect-src 'self' https://dc.services.visualstudio.com https://*.microsoftonline.com https://login.microsoftonline.com",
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