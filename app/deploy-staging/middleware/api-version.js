/**
 * API Versioning Middleware
 *
 * Provides version-aware routing with backward-compatible redirects
 * from unversioned /api/* paths to /api/v1/*.
 */

const { logger } = require('../utility/logger');

const CURRENT_VERSION = 1;
const SUPPORTED_VERSIONS = [1];

/**
 * Middleware that adds the X-API-Version response header.
 */
function versionHeader(version) {
  return function (req, res, next) {
    res.set('X-API-Version', String(version));
    next();
  };
}

/**
 * Creates an Express Router with the version header pre-applied.
 */
function createVersionedRouter(version) {
  const express = require('express');
  const router = express.Router();
  router.use(versionHeader(version));
  return router;
}

/**
 * Middleware that rejects requests to unsupported API versions.
 * Must be mounted at the app level (matches full req.path).
 */
function rejectUnsupportedVersions() {
  return function (req, res, next) {
    const match = req.path.match(/^\/api\/v(\d+)(\/|$)/);
    if (match) {
      const version = parseInt(match[1], 10);
      if (!SUPPORTED_VERSIONS.includes(version)) {
        return res.status(404).json({
          error: 'API version not found',
          message: 'API version v' + version + ' is not supported. Supported versions: ' +
            SUPPORTED_VERSIONS.map(function (v) { return 'v' + v; }).join(', '),
          supportedVersions: SUPPORTED_VERSIONS.map(function (v) { return 'v' + v; }),
        });
      }
    }
    next();
  };
}

/**
 * Middleware that redirects unversioned /api/* requests to /api/v1/*.
 * Uses 302 for GET/HEAD and 307 for other methods to preserve request method.
 */
function backwardCompatibleRedirect() {
  return function (req, res, next) {
    if (!req.path.startsWith('/api/') && req.path !== '/api') {
      return next();
    }

    // Skip if already versioned
    if (/^\/api\/v\d+(\/|$)/.test(req.path)) {
      return next();
    }

    // Log deprecation warning for unversioned API calls
    logger.warn('Deprecated unversioned API call: %s %s — use /api/v1/ prefix', req.method, req.originalUrl);

    // Build redirect URL preserving query string
    var remainder = req.path.substring(4); // strip '/api'
    var queryIndex = req.originalUrl.indexOf('?');
    var query = queryIndex !== -1 ? req.originalUrl.substring(queryIndex) : '';
    var newUrl = '/api/v1' + remainder + query;

    res.set('Deprecation', 'version=unversioned; date="2025-01-01"; ref="https://github.com/ivegamsft/COECheck/docs/ROUTES_AND_ROLES.md"');

    if (req.method === 'GET' || req.method === 'HEAD') {
      res.redirect(302, newUrl);
    } else {
      res.redirect(307, newUrl);
    }
  };
}

module.exports = {
  CURRENT_VERSION: CURRENT_VERSION,
  SUPPORTED_VERSIONS: SUPPORTED_VERSIONS,
  versionHeader: versionHeader,
  createVersionedRouter: createVersionedRouter,
  rejectUnsupportedVersions: rejectUnsupportedVersions,
  backwardCompatibleRedirect: backwardCompatibleRedirect,
};
