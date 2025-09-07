const { createLogger, format, transports } = require('winston');
const { v4: uuidv4 } = require('uuid');

//TODO: Where is app insights?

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

module.exports = { logger, requestIdMiddleware, withReq };
