/**
 * Admin API for managing Entra ID group-to-role mappings.
 * Allows admins to configure which security groups map to which application roles.
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const requireFlag = require('../middleware/require-flag');
const { logger, withReq } = require('../utility/logger');

const MAPPINGS_FILE = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'group-role-mappings.json');
const VALID_ROLES = ['Assessment.Admin', 'Assessment.Contributor', 'Assessment.Reader'];

// Gate all routes behind user-management feature flag
router.use(requireFlag('user-management'));

// ─── Helpers ────────────────────────────────────────────────────────────

function readMappingsFile() {
    try {
        return JSON.parse(fs.readFileSync(MAPPINGS_FILE, 'utf8'));
    } catch {
        return { mappings: [], settings: { enabled: true, source: 'groups', fallbackToDirectRoles: true } };
    }
}

function writeMappingsFile(data) {
    fs.writeFileSync(MAPPINGS_FILE, JSON.stringify(data, null, 2));
}

/**
 * Validate a UUID format (simple check for Entra group IDs)
 */
function isValidUuid(str) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

// ─── GET /group-mappings — list all group-role mappings ─────────────────

router.get('/', async function (req, res) {
    try {
        if (process.env.NODE_ENV === 'development') {
            const data = readMappingsFile();
            return res.json(data.mappings || []);
        }

        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('SystemConfig', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: 'group-role-mappings' }],
        });

        const config = results[0] || { mappings: [] };
        res.json(config.mappings || []);
    } catch (error) {
        logger.error('Error listing group mappings', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to list group mappings' });
    }
});

// ─── POST /group-mappings — add a new mapping ──────────────────────────

router.post('/', async function (req, res) {
    try {
        const { groupId, groupName, role, description } = req.body;

        if (!groupId || !isValidUuid(groupId)) {
            return res.status(400).json({ error: 'Invalid or missing groupId. Must be a valid UUID.' });
        }
        if (!role || !VALID_ROLES.includes(role)) {
            return res.status(400).json({ error: 'Invalid role. Must be one of: ' + VALID_ROLES.join(', ') });
        }
        if (!groupName || typeof groupName !== 'string') {
            return res.status(400).json({ error: 'groupName is required' });
        }

        const newMapping = {
            groupId,
            groupName,
            role,
            description: description || '',
        };

        if (process.env.NODE_ENV === 'development') {
            const data = readMappingsFile();
            const existing = (data.mappings || []).find(m => m.groupId === groupId);
            if (existing) {
                return res.status(409).json({ error: 'A mapping for this groupId already exists' });
            }
            data.mappings = data.mappings || [];
            data.mappings.push(newMapping);
            writeMappingsFile(data);
            clearEnrichCache();
            return res.status(201).json(newMapping);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('SystemConfig', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: 'group-role-mappings' }],
        });

        const config = results[0] || { id: 'group-role-mappings', mappings: [], settings: { enabled: true, source: 'groups', fallbackToDirectRoles: true } };
        const existing = (config.mappings || []).find(m => m.groupId === groupId);
        if (existing) {
            return res.status(409).json({ error: 'A mapping for this groupId already exists' });
        }

        config.mappings = config.mappings || [];
        config.mappings.push(newMapping);
        await cosmosManager.upsertDocument('SystemConfig', 'group-role-mappings', config);
        clearEnrichCache();

        res.status(201).json(newMapping);
    } catch (error) {
        logger.error('Error adding group mapping', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to add group mapping' });
    }
});

// ─── PUT /group-mappings/:groupId — update a mapping ───────────────────

router.put('/:groupId', async function (req, res) {
    try {
        const { groupId } = req.params;
        const { groupName, role, description } = req.body;

        if (role && !VALID_ROLES.includes(role)) {
            return res.status(400).json({ error: 'Invalid role. Must be one of: ' + VALID_ROLES.join(', ') });
        }

        if (process.env.NODE_ENV === 'development') {
            const data = readMappingsFile();
            const idx = (data.mappings || []).findIndex(m => m.groupId === groupId);
            if (idx === -1) {
                return res.status(404).json({ error: 'Group mapping not found' });
            }
            if (groupName !== undefined) data.mappings[idx].groupName = groupName;
            if (role !== undefined) data.mappings[idx].role = role;
            if (description !== undefined) data.mappings[idx].description = description;
            writeMappingsFile(data);
            clearEnrichCache();
            return res.json(data.mappings[idx]);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('SystemConfig', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: 'group-role-mappings' }],
        });

        const config = results[0];
        if (!config) {
            return res.status(404).json({ error: 'Group mapping not found' });
        }

        const idx = (config.mappings || []).findIndex(m => m.groupId === groupId);
        if (idx === -1) {
            return res.status(404).json({ error: 'Group mapping not found' });
        }

        if (groupName !== undefined) config.mappings[idx].groupName = groupName;
        if (role !== undefined) config.mappings[idx].role = role;
        if (description !== undefined) config.mappings[idx].description = description;

        await cosmosManager.upsertDocument('SystemConfig', 'group-role-mappings', config);
        clearEnrichCache();

        res.json(config.mappings[idx]);
    } catch (error) {
        logger.error('Error updating group mapping', withReq(req, { groupId: req.params.groupId, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update group mapping' });
    }
});

// ─── DELETE /group-mappings/:groupId — remove a mapping ────────────────

router.delete('/:groupId', async function (req, res) {
    try {
        const { groupId } = req.params;

        if (process.env.NODE_ENV === 'development') {
            const data = readMappingsFile();
            const idx = (data.mappings || []).findIndex(m => m.groupId === groupId);
            if (idx === -1) {
                return res.status(404).json({ error: 'Group mapping not found' });
            }
            data.mappings.splice(idx, 1);
            writeMappingsFile(data);
            clearEnrichCache();
            return res.json({ success: true });
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('SystemConfig', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: 'group-role-mappings' }],
        });

        const config = results[0];
        if (!config) {
            return res.status(404).json({ error: 'Group mapping not found' });
        }

        const idx = (config.mappings || []).findIndex(m => m.groupId === groupId);
        if (idx === -1) {
            return res.status(404).json({ error: 'Group mapping not found' });
        }

        config.mappings.splice(idx, 1);
        await cosmosManager.upsertDocument('SystemConfig', 'group-role-mappings', config);
        clearEnrichCache();

        res.json({ success: true });
    } catch (error) {
        logger.error('Error deleting group mapping', withReq(req, { groupId: req.params.groupId, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to delete group mapping' });
    }
});

// ─── GET /group-mappings/settings — get RBAC settings ──────────────────

router.get('/settings', async function (req, res) {
    try {
        if (process.env.NODE_ENV === 'development') {
            const data = readMappingsFile();
            return res.json(data.settings || {});
        }

        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('SystemConfig', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: 'group-role-mappings' }],
        });

        const config = results[0] || {};
        res.json(config.settings || {});
    } catch (error) {
        logger.error('Error getting RBAC settings', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to get RBAC settings' });
    }
});

// ─── PUT /group-mappings/settings — update RBAC settings ───────────────

router.put('/settings', async function (req, res) {
    try {
        const { enabled, source, fallbackToDirectRoles } = req.body;

        if (process.env.NODE_ENV === 'development') {
            const data = readMappingsFile();
            data.settings = data.settings || {};
            if (enabled !== undefined) data.settings.enabled = Boolean(enabled);
            if (source !== undefined) data.settings.source = source;
            if (fallbackToDirectRoles !== undefined) data.settings.fallbackToDirectRoles = Boolean(fallbackToDirectRoles);
            writeMappingsFile(data);
            clearEnrichCache();
            return res.json(data.settings);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('SystemConfig', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: 'group-role-mappings' }],
        });

        const config = results[0] || { id: 'group-role-mappings', mappings: [], settings: {} };
        config.settings = config.settings || {};
        if (enabled !== undefined) config.settings.enabled = Boolean(enabled);
        if (source !== undefined) config.settings.source = source;
        if (fallbackToDirectRoles !== undefined) config.settings.fallbackToDirectRoles = Boolean(fallbackToDirectRoles);

        await cosmosManager.upsertDocument('SystemConfig', 'group-role-mappings', config);
        clearEnrichCache();

        res.json(config.settings);
    } catch (error) {
        logger.error('Error updating RBAC settings', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update RBAC settings' });
    }
});

/**
 * Clear the enrich-roles middleware cache when mappings are changed.
 */
function clearEnrichCache() {
    try {
        const { clearCache } = require('../middleware/enrich-roles');
        clearCache();
    } catch {
        // enrich-roles module may not be loaded yet — safe to ignore
    }
}

module.exports = router;
