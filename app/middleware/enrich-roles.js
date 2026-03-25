/**
 * Enrich-roles middleware for NextRung
 * Runs AFTER jwt-auth and BEFORE authorize to derive roles from Entra ID group memberships.
 * Maps security group object IDs (from JWT `groups` claim) to application roles
 * using a configurable group-to-role mapping table.
 */

const path = require('path');
const fs = require('fs');
const { logger, withReq } = require('../utility/logger');

const MAPPINGS_FILE = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'group-role-mappings.json');

// In-memory cache for group-role mappings
let cachedMappings = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Load group-role mappings from dev-fallback JSON (dev) or Cosmos DB (prod).
 * Results are cached for CACHE_TTL_MS to avoid repeated reads.
 */
async function loadMappings() {
    const now = Date.now();
    if (cachedMappings && (now - cacheTimestamp) < CACHE_TTL_MS) {
        return cachedMappings;
    }

    const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

    if (isDevMode) {
        try {
            const data = JSON.parse(fs.readFileSync(MAPPINGS_FILE, 'utf8'));
            cachedMappings = data;
            cacheTimestamp = now;
            return data;
        } catch {
            cachedMappings = { mappings: [], settings: { enabled: false, fallbackToDirectRoles: true } };
            cacheTimestamp = now;
            return cachedMappings;
        }
    }

    // Production: read from Cosmos DB
    try {
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('SystemConfig', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: 'group-role-mappings' }],
        });

        if (results.length > 0) {
            cachedMappings = results[0];
            cacheTimestamp = now;
            return cachedMappings;
        }
    } catch (err) {
        logger.error('Failed to load mappings from Cosmos DB', { error: err.message });
    }

    // Fallback to empty mappings
    cachedMappings = { mappings: [], settings: { enabled: false, fallbackToDirectRoles: true } };
    cacheTimestamp = now;
    return cachedMappings;
}

/**
 * Clear the cached mappings (used when mappings are updated via admin API).
 */
function clearCache() {
    cachedMappings = null;
    cacheTimestamp = 0;
}

/**
 * Express middleware that enriches req.user.roles with group-derived roles.
 */
async function enrichRoles(req, res, next) {
    // Skip in development mode — mock user already has roles
    if (process.env.NODE_ENV === 'development') {
        return next();
    }

    // Skip if no authenticated user
    if (!req.user) {
        return next();
    }

    try {
        const config = await loadMappings();
        const settings = config.settings || {};

        // Skip if group-based RBAC is disabled
        if (!settings.enabled) {
            return next();
        }

        const mappings = config.mappings || [];
        const groupsInToken = req.user._json?.groups || [];

        // Map group IDs to roles
        const mappedRoles = groupsInToken
            .map(gid => mappings.find(m => m.groupId === gid))
            .filter(Boolean)
            .map(m => m.role);

        const directRoles = req.user.roles || [];

        if (mappedRoles.length > 0) {
            // Merge direct roles with group-derived roles, deduplicate
            req.user.roles = [...new Set([...directRoles, ...mappedRoles])];
        } else if (settings.fallbackToDirectRoles) {
            // No group mappings matched — keep existing JWT roles
            req.user.roles = directRoles;
        } else {
            // No fallback — user gets only what groups provide (empty)
            req.user.roles = [];
        }

        logger.info('Roles enriched for user', withReq(req, { directRoles, mappedRoles, finalRoles: req.user.roles }));
    } catch (err) {
        logger.error('Error enriching roles', withReq(req, { error: err.message }));
        // On error, don't block the request — keep existing roles
    }

    next();
}

module.exports = enrichRoles;
module.exports.clearCache = clearCache;
module.exports.loadMappings = loadMappings;
