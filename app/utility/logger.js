const { createLogger, format, transports } = require('winston');
const { v4: uuidv4 } = require('uuid');

// Application Insights integration - check if available
let appInsights = null;
try {
    // Application Insights is configured in config/appInsights.js during startup
    appInsights = require('applicationinsights');
    if (!appInsights.defaultClient) {
        appInsights = null; // Not initialized yet
    }
} catch (error) {
    // Application Insights not configured or not installed
    appInsights = null;
}

// Correlation ID middleware for Express
function requestIdMiddleware(req, res, next) {
    const hdrId = req.headers['x-request-id'] || req.headers['x-correlation-id'];
    const id = (typeof hdrId === 'string' && hdrId.trim()) ? hdrId.trim() : uuidv4();
    req.correlationId = id;
    res.setHeader('x-request-id', id);
    next();
}

// Build a JSON logger with minimal PII and timestamp
const logger = createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.splat(),
        format.json()
    ),
    transports: [
        new transports.Console()
    ]
});

// Helper to attach correlation id to log meta
function withReq(req, meta = {}) {
    return Object.assign({ correlationId: req && req.correlationId }, meta);
}

// Enhanced logger with Application Insights integration
const enhancedLogger = {
    // Proxy all winston methods
    ...logger,
    
    // Custom methods that also log to Application Insights when available
    info: function(message, meta = {}) {
        logger.info(message, meta);
        if (appInsights?.defaultClient) {
            appInsights.defaultClient.trackTrace({
                message: message,
                severityLevel: 1, // Information
                properties: meta
            });
        }
    },
    
    warn: function(message, meta = {}) {
        logger.warn(message, meta);
        if (appInsights?.defaultClient) {
            appInsights.defaultClient.trackTrace({
                message: message,
                severityLevel: 2, // Warning
                properties: meta
            });
        }
    },
    
    error: function(message, meta = {}) {
        logger.error(message, meta);
        if (appInsights?.defaultClient) {
            if (meta.error || meta.stack) {
                // Log as exception if error object provided
                appInsights.defaultClient.trackException({
                    exception: meta.error || new Error(message),
                    properties: meta
                });
            } else {
                appInsights.defaultClient.trackTrace({
                    message: message,
                    severityLevel: 3, // Error
                    properties: meta
                });
            }
        }
    }
};

module.exports = { logger: enhancedLogger, requestIdMiddleware, withReq };
