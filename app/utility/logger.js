'use strict';

const { createLogger, format, transports } = require('winston');
const { v4: uuidv4 } = require('uuid');

/**
 * Lazily resolve Application Insights defaultClient.
 * Module load often happens before config/appInsights.js setup runs, so never
 * cache "null" from require-time.
 */
function getAiClient() {
    try {
        const appInsights = require('applicationinsights');
        return appInsights.defaultClient || null;
    } catch (_error) {
        return null;
    }
}

function requestIdMiddleware(req, res, next) {
    const hdrId = req.headers['x-request-id'] || req.headers['x-correlation-id'];
    const id = typeof hdrId === 'string' && hdrId.trim() ? hdrId.trim() : uuidv4();
    req.correlationId = id;
    res.setHeader('x-request-id', id);
    next();
}

const logger = createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.splat(),
        format.json()
    ),
    transports: [new transports.Console()],
});

function withReq(req, meta = {}) {
    return Object.assign({ correlationId: req && req.correlationId }, meta);
}

const enhancedLogger = {
    ...logger,

    info: function (message, meta = {}) {
        logger.info(message, meta);
        const client = getAiClient();
        if (client) {
            client.trackTrace({
                message: message,
                severityLevel: 1,
                properties: meta,
            });
        }
    },

    warn: function (message, meta = {}) {
        logger.warn(message, meta);
        const client = getAiClient();
        if (client) {
            client.trackTrace({
                message: message,
                severityLevel: 2,
                properties: meta,
            });
        }
    },

    error: function (message, meta = {}) {
        logger.error(message, meta);
        const client = getAiClient();
        if (client) {
            if (meta.error || meta.stack) {
                client.trackException({
                    exception: meta.error || new Error(message),
                    properties: meta,
                });
            } else {
                client.trackTrace({
                    message: message,
                    severityLevel: 3,
                    properties: meta,
                });
            }
        }
    },

    debug: function (message, meta = {}) {
        logger.debug(message, meta);
    },
};

module.exports = {
    logger: enhancedLogger,
    requestIdMiddleware,
    withReq,
    getAiClient,
};
