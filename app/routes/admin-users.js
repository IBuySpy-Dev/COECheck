/**
 * Admin user management routes for NextRung
 * Provides endpoints for listing users, updating roles, and managing user status.
 * Also exposes the activity log endpoint.
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } = require('../config/constants');
const { logActivity, getActivities, ACTIONS } = require('../utility/activity-logger');
const { logger, withReq } = require('../utility/logger');
const { validate, schemas } = require('../middleware/schema-validator');

const DEV_USERS_PATH = path.join(__dirname, '../config/dev-fallback/coecheck/data/users.json');

const VALID_ROLES = ['Assessment.Admin', 'Assessment.Contributor', 'Assessment.Reader'];

// ─── Helpers ────────────────────────────────────────────────────────────

function readDevUsers() {
    if (!fs.existsSync(DEV_USERS_PATH)) return [];
    return JSON.parse(fs.readFileSync(DEV_USERS_PATH, 'utf8'));
}

function writeDevUsers(users) {
    fs.writeFileSync(DEV_USERS_PATH, JSON.stringify(users, null, 2));
}

function getActorId(req) {
    return req.user?._json?.oid || req.user?.id || 'unknown';
}

// ─── GET /api/admin/users — list all users (paginated, searchable) ──────

router.get('/users', async function (req, res) {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(req.query.pageSize) || DEFAULT_PAGE_SIZE));
        const search = (req.query.search || '').toLowerCase().trim();

        if (process.env.NODE_ENV === 'development') {
            let users = readDevUsers();

            if (search) {
                users = users.filter(u =>
                    (u.displayName || '').toLowerCase().includes(search) ||
                    (u.email || '').toLowerCase().includes(search)
                );
            }

            users.sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));
            const total = users.length;
            const start = (page - 1) * pageSize;
            const items = users.slice(start, start + pageSize);

            return res.json({ items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
        }

        // Production: Cosmos DB
        const data = require('../config/data');
        const client = await data.docDbClient();
        const collLink = `dbs/${data.db}/colls/Users`;

        let queryFilter = '1=1';
        if (search) {
            const safe = search.replace(/'/g, "''");
            queryFilter += ` AND (CONTAINS(LOWER(c.displayName), '${safe}') OR CONTAINS(LOWER(c.email), '${safe}'))`;
        }

        const countSpec = { query: `SELECT VALUE COUNT(1) FROM c WHERE ${queryFilter}` };
        const countResult = await client.queryDocuments(collLink, countSpec).toArrayAsync();
        const total = countResult.feed[0] || 0;

        const offset = (page - 1) * pageSize;
        const querySpec = {
            query: `SELECT * FROM c WHERE ${queryFilter} ORDER BY c.displayName OFFSET ${offset} LIMIT ${pageSize}`
        };
        const result = await client.queryDocuments(collLink, querySpec).toArrayAsync();

        res.json({
            items: result.feed,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize),
        });
    } catch (error) {
        logger.error('Error listing users', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to list users' });
    }
});

// ─── GET /api/admin/users/:id — get single user ────────────────────────

router.get('/users/:id', async function (req, res) {
    try {
        const userId = req.params.id;

        if (process.env.NODE_ENV === 'development') {
            const users = readDevUsers();
            const user = users.find(u => u.id === userId);
            if (!user) return res.status(404).json({ error: 'User not found' });
            return res.json(user);
        }

        const data = require('../config/data');
        const client = await data.docDbClient();
        const docLink = `dbs/${data.db}/colls/Users/docs/${encodeURIComponent(userId)}`;
        const doc = await client.readDocumentAsync(docLink);
        res.json(doc.resource);
    } catch (error) {
        logger.error('Error getting user', withReq(req, { userId: req.params.id, error: error.message, stack: error.stack }));
        res.status(error.code === 404 ? 404 : 500).json({ error: 'Failed to get user' });
    }
});

// ─── PUT /api/admin/users/:id/role — update user role ───────────────────

router.put('/users/:id/role', validate(schemas.updateAdminUserRole), async function (req, res) {
    try {
        const userId = req.params.id;
        const { role } = req.body;

        if (!role || !VALID_ROLES.includes(role)) {
            return res.status(400).json({ error: 'Invalid role. Must be one of: ' + VALID_ROLES.join(', ') });
        }

        const actorId = getActorId(req);

        if (process.env.NODE_ENV === 'development') {
            const users = readDevUsers();
            const user = users.find(u => u.id === userId);
            if (!user) return res.status(404).json({ error: 'User not found' });

            const oldRole = user.role;
            user.role = role;
            writeDevUsers(users);

            await logActivity(actorId, ACTIONS.ROLE_CHANGE, {
                targetUserId: userId,
                targetUserName: user.displayName,
                oldRole,
                newRole: role,
            }, req);

            return res.json({
                ...user,
                warning: 'Local role updated. Note: In production, roles are derived from Entra ID group memberships. This local change will be overridden by JWT claims on next login.'
            });
        }

        // Production: Cosmos DB
        const data = require('../config/data');
        const client = await data.docDbClient();
        const collLink = `dbs/${data.db}/colls/Users`;
        const docLink = `dbs/${data.db}/colls/Users/docs/${encodeURIComponent(userId)}`;

        const doc = await client.readDocumentAsync(docLink);
        const user = doc.resource;
        const oldRole = user.role;
        user.role = role;

        await client.upsertDocumentAsync(collLink, user);

        await logActivity(actorId, ACTIONS.ROLE_CHANGE, {
            targetUserId: userId,
            targetUserName: user.displayName,
            oldRole,
            newRole: role,
        }, req);

        res.json({
            ...user,
            warning: 'Local role updated. Note: In production, roles are derived from Entra ID group memberships. This local change will be overridden by JWT claims on next login.'
        });
    } catch (error) {
        logger.error('Error updating user role', withReq(req, { userId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update user role' });
    }
});

// ─── GET /api/admin/users/:id/groups — get user's group-derived roles ──

router.get('/users/:id/groups', async function (req, res) {
    try {
        const userId = req.params.id;
        const { loadMappings } = require('../middleware/enrich-roles');
        const config = await loadMappings();
        const mappings = config.mappings || [];

        // In dev mode, return mock group info from local data
        if (process.env.NODE_ENV === 'development') {
            const users = readDevUsers();
            const user = users.find(u => u.id === userId);
            if (!user) return res.status(404).json({ error: 'User not found' });

            // Find which groups would map to the user's current role
            const matchingMappings = mappings.filter(m => m.role === user.role);
            return res.json({
                userId,
                displayName: user.displayName,
                currentRole: user.role,
                groupMappings: matchingMappings,
                source: config.settings?.enabled ? 'groups' : 'direct',
            });
        }

        // Production: look up the user
        const data = require('../config/data');
        const client = await data.docDbClient();
        const docLink = `dbs/${data.db}/colls/Users/docs/${encodeURIComponent(userId)}`;

        const doc = await client.readDocumentAsync(docLink);
        const user = doc.resource;

        const matchingMappings = mappings.filter(m => m.role === user.role);
        res.json({
            userId,
            displayName: user.displayName,
            currentRole: user.role,
            groupMappings: matchingMappings,
            source: config.settings?.enabled ? 'groups' : 'direct',
        });
    } catch (error) {
        logger.error('Error getting user groups', withReq(req, { userId: req.params.id, error: error.message, stack: error.stack }));
        res.status(error.code === 404 ? 404 : 500).json({ error: 'Failed to get user groups' });
    }
});

// ─── PUT /api/admin/users/:id/status — activate/deactivate user ────────

router.put('/users/:id/status', validate(schemas.updateAdminUserStatus), async function (req, res) {
    try {
        const userId = req.params.id;
        const { status } = req.body;

        if (!status || !['active', 'inactive'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status. Must be "active" or "inactive".' });
        }

        const actorId = getActorId(req);
        const actionType = status === 'active' ? ACTIONS.USER_ACTIVATE : ACTIONS.USER_DEACTIVATE;

        if (process.env.NODE_ENV === 'development') {
            const users = readDevUsers();
            const user = users.find(u => u.id === userId);
            if (!user) return res.status(404).json({ error: 'User not found' });

            user.status = status;
            writeDevUsers(users);

            await logActivity(actorId, actionType, {
                targetUserId: userId,
                targetUserName: user.displayName,
                newStatus: status,
            }, req);

            return res.json(user);
        }

        // Production: Cosmos DB
        const data = require('../config/data');
        const client = await data.docDbClient();
        const collLink = `dbs/${data.db}/colls/Users`;
        const docLink = `dbs/${data.db}/colls/Users/docs/${encodeURIComponent(userId)}`;

        const doc = await client.readDocumentAsync(docLink);
        const user = doc.resource;
        user.status = status;

        await client.upsertDocumentAsync(collLink, user);

        await logActivity(actorId, actionType, {
            targetUserId: userId,
            targetUserName: user.displayName,
            newStatus: status,
        }, req);

        res.json(user);
    } catch (error) {
        logger.error('Error updating user status', withReq(req, { userId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update user status' });
    }
});

// ─── GET /api/admin/activity — activity log ─────────────────────────────

router.get('/activity', async function (req, res) {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(req.query.pageSize) || DEFAULT_PAGE_SIZE));
        const { userId, action, startDate, endDate } = req.query;

        const result = await getActivities({ page, pageSize, userId, action, startDate, endDate });
        res.json(result);
    } catch (error) {
        logger.error('Error getting activity log', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to get activity log' });
    }
});

module.exports = router;
