/**
 * Group Coordinator routes for NextRung
 * Manages assessment groups: CRUD, member invitations, and progress metrics.
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { logActivity, ACTIONS } = require('../utility/activity-logger');
const { logger, withReq } = require('../utility/logger');
const { validate, schemas } = require('../middleware/schema-validator');

const DEV_GROUPS_PATH = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-groups.json');

// ─── Helpers ────────────────────────────────────────────────────────────

function readDevGroups() {
    if (!fs.existsSync(DEV_GROUPS_PATH)) return [];
    const content = fs.readFileSync(DEV_GROUPS_PATH, 'utf8');
    if (!content || !content.trim()) return [];
    return JSON.parse(content);
}

function writeDevGroups(groups) {
    fs.writeFileSync(DEV_GROUPS_PATH, JSON.stringify(groups, null, 2));
}

function getActorId(req) {
    return req.user?._json?.oid || req.user?.id || 'unknown';
}

function computeMetrics(group) {
    const members = group.members || [];
    const total = members.length;
    if (total === 0) {
        return {
            totalMembers: 0,
            completedCount: 0,
            inProgressCount: 0,
            invitedCount: 0,
            completionRate: 0,
            averageScore: null,
            scoreDistribution: { low: 0, medium: 0, high: 0, excellent: 0 },
        };
    }

    const completed = members.filter(m => m.status === 'completed');
    const inProgress = members.filter(m => m.status === 'in_progress');
    const invited = members.filter(m => m.status === 'invited');
    const scores = completed.map(m => m.score).filter(s => s != null);
    const avgScore = scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : null;

    // Score distribution: low (0-49), medium (50-69), high (70-89), excellent (90-100)
    const distribution = { low: 0, medium: 0, high: 0, excellent: 0 };
    scores.forEach(s => {
        if (s < 50) distribution.low++;
        else if (s < 70) distribution.medium++;
        else if (s < 90) distribution.high++;
        else distribution.excellent++;
    });

    return {
        totalMembers: total,
        completedCount: completed.length,
        inProgressCount: inProgress.length,
        invitedCount: invited.length,
        completionRate: Math.round((completed.length / total) * 100),
        averageScore: avgScore,
        scoreDistribution: distribution,
    };
}

// ─── GET / — list all assessment groups ─────────────────────────────────

router.get('/', async function (req, res) {
    try {
        if (process.env.NODE_ENV === 'development') {
            const groups = readDevGroups();
            return res.json(groups.map(g => ({
                id: g.id,
                name: g.name,
                description: g.description,
                assessmentTypeKey: g.assessmentTypeKey,
                dueDate: g.dueDate,
                memberCount: (g.members || []).length,
                metrics: computeMetrics(g),
                createdBy: g.createdBy,
                createdAt: g.createdAt,
                updatedAt: g.updatedAt,
            })));
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('AssessmentGroups', {
            query: 'SELECT * FROM c',
            parameters: [],
        });

        res.json((results || []).map(g => ({
            id: g.id,
            name: g.name,
            description: g.description,
            assessmentTypeKey: g.assessmentTypeKey,
            dueDate: g.dueDate,
            memberCount: (g.members || []).length,
            metrics: computeMetrics(g),
            createdBy: g.createdBy,
            createdAt: g.createdAt,
            updatedAt: g.updatedAt,
        })));
    } catch (error) {
        logger.error('Error listing assessment groups', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to list assessment groups' });
    }
});

// ─── POST / — create a new assessment group ─────────────────────────────

router.post('/', validate(schemas.createAssessmentGroup), async function (req, res) {
    try {
        const { name, description, assessmentTypeKey, dueDate } = req.body;

        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Group name is required' });
        }
        if (!assessmentTypeKey || typeof assessmentTypeKey !== 'string' || !assessmentTypeKey.trim()) {
            return res.status(400).json({ error: 'Assessment type key is required' });
        }

        const actorId = getActorId(req);
        const now = new Date().toISOString();
        const newGroup = {
            id: crypto.randomUUID(),
            name: name.trim(),
            description: (description || '').trim(),
            assessmentTypeKey: assessmentTypeKey.trim(),
            dueDate: dueDate || null,
            members: [],
            createdBy: actorId,
            createdAt: now,
            updatedAt: now,
        };

        if (process.env.NODE_ENV === 'development') {
            const groups = readDevGroups();
            groups.push(newGroup);
            writeDevGroups(groups);

            await logActivity(actorId, ACTIONS.GROUP_CREATE, {
                groupId: newGroup.id,
                groupName: newGroup.name,
                assessmentTypeKey: newGroup.assessmentTypeKey,
            }, req);

            return res.status(201).json(newGroup);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();
        await cosmosManager.upsertDocument('AssessmentGroups', newGroup.id, newGroup);

        await logActivity(actorId, ACTIONS.GROUP_CREATE, {
            groupId: newGroup.id,
            groupName: newGroup.name,
            assessmentTypeKey: newGroup.assessmentTypeKey,
        }, req);

        res.status(201).json(newGroup);
    } catch (error) {
        logger.error('Error creating assessment group', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to create assessment group' });
    }
});

// ─── GET /:id — get group with members and metrics ──────────────────────

router.get('/:id', async function (req, res) {
    try {
        const groupId = req.params.id;

        if (process.env.NODE_ENV === 'development') {
            const groups = readDevGroups();
            const group = groups.find(g => g.id === groupId);
            if (!group) return res.status(404).json({ error: 'Assessment group not found' });
            return res.json({ ...group, metrics: computeMetrics(group) });
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('AssessmentGroups', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: groupId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Assessment group not found' });
        }

        const group = results[0];
        res.json({ ...group, metrics: computeMetrics(group) });
    } catch (error) {
        logger.error('Error getting assessment group', withReq(req, { groupId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to get assessment group' });
    }
});

// ─── PUT /:id — update group metadata ───────────────────────────────────

router.put('/:id', validate(schemas.updateAssessmentGroup), async function (req, res) {
    try {
        const groupId = req.params.id;
        const { name, description, dueDate } = req.body;
        const actorId = getActorId(req);

        if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
            return res.status(400).json({ error: 'Group name cannot be empty' });
        }

        if (process.env.NODE_ENV === 'development') {
            const groups = readDevGroups();
            const group = groups.find(g => g.id === groupId);
            if (!group) return res.status(404).json({ error: 'Assessment group not found' });

            if (name !== undefined) group.name = name.trim();
            if (description !== undefined) group.description = description.trim();
            if (dueDate !== undefined) group.dueDate = dueDate;
            group.updatedAt = new Date().toISOString();
            writeDevGroups(groups);

            return res.json(group);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('AssessmentGroups', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: groupId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Assessment group not found' });
        }

        const group = results[0];
        if (name !== undefined) group.name = name.trim();
        if (description !== undefined) group.description = description.trim();
        if (dueDate !== undefined) group.dueDate = dueDate;
        group.updatedAt = new Date().toISOString();

        await cosmosManager.upsertDocument('AssessmentGroups', groupId, group);
        res.json(group);
    } catch (error) {
        logger.error('Error updating assessment group', withReq(req, { groupId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update assessment group' });
    }
});

// ─── DELETE /:id — delete group (admin only) ────────────────────────────

router.delete('/:id', async function (req, res) {
    try {
        const groupId = req.params.id;
        const actorId = getActorId(req);

        if (process.env.NODE_ENV === 'development') {
            const groups = readDevGroups();
            const idx = groups.findIndex(g => g.id === groupId);
            if (idx === -1) return res.status(404).json({ error: 'Assessment group not found' });

            const deleted = groups[idx];
            groups.splice(idx, 1);
            writeDevGroups(groups);

            await logActivity(actorId, ACTIONS.GROUP_DELETE, {
                groupId,
                groupName: deleted.name,
            }, req);

            return res.json({ success: true });
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('AssessmentGroups', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: groupId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Assessment group not found' });
        }

        const deleted = results[0];
        await cosmosManager.deleteDocument('AssessmentGroups', groupId);

        await logActivity(actorId, ACTIONS.GROUP_DELETE, {
            groupId,
            groupName: deleted.name,
        }, req);

        res.json({ success: true });
    } catch (error) {
        logger.error('Error deleting assessment group', withReq(req, { groupId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to delete assessment group' });
    }
});

// ─── POST /:id/invite — invite members by email ────────────────────────

router.post('/:id/invite', validate(schemas.inviteAssessmentGroupMembers), async function (req, res) {
    try {
        const groupId = req.params.id;
        const { emails } = req.body;
        const actorId = getActorId(req);

        if (!emails || !Array.isArray(emails) || emails.length === 0) {
            return res.status(400).json({ error: 'emails array is required and must not be empty' });
        }

        const validEmails = emails
            .filter(e => typeof e === 'string' && e.trim())
            .map(e => e.trim().toLowerCase());

        if (validEmails.length === 0) {
            return res.status(400).json({ error: 'No valid email addresses provided' });
        }

        if (process.env.NODE_ENV === 'development') {
            const groups = readDevGroups();
            const group = groups.find(g => g.id === groupId);
            if (!group) return res.status(404).json({ error: 'Assessment group not found' });

            group.members = group.members || [];
            const now = new Date().toISOString();
            const added = [];
            const skipped = [];

            for (const email of validEmails) {
                if (group.members.some(m => m.email === email)) {
                    skipped.push(email);
                    continue;
                }
                const member = {
                    userId: crypto.randomUUID(),
                    displayName: email.split('@')[0],
                    email,
                    invitedAt: now,
                    status: 'invited',
                    assessmentId: null,
                    completedAt: null,
                    score: null,
                };
                group.members.push(member);
                added.push(member);
            }

            group.updatedAt = now;
            writeDevGroups(groups);

            await logActivity(actorId, ACTIONS.GROUP_INVITE, {
                groupId,
                groupName: group.name,
                invitedEmails: validEmails,
                addedCount: added.length,
                skippedCount: skipped.length,
            }, req);

            return res.status(201).json({ added, skipped });
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('AssessmentGroups', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: groupId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Assessment group not found' });
        }

        const group = results[0];
        group.members = group.members || [];
        const now = new Date().toISOString();
        const added = [];
        const skipped = [];

        for (const email of validEmails) {
            if (group.members.some(m => m.email === email)) {
                skipped.push(email);
                continue;
            }
            const member = {
                userId: crypto.randomUUID(),
                displayName: email.split('@')[0],
                email,
                invitedAt: now,
                status: 'invited',
                assessmentId: null,
                completedAt: null,
                score: null,
            };
            group.members.push(member);
            added.push(member);
        }

        group.updatedAt = now;
        await cosmosManager.upsertDocument('AssessmentGroups', groupId, group);

        await logActivity(actorId, ACTIONS.GROUP_INVITE, {
            groupId,
            groupName: group.name,
            invitedEmails: validEmails,
            addedCount: added.length,
            skippedCount: skipped.length,
        }, req);

        res.status(201).json({ added, skipped });
    } catch (error) {
        logger.error('Error inviting members', withReq(req, { groupId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to invite members' });
    }
});

// ─── DELETE /:id/members/:userId — remove member from group ─────────────

router.delete('/:id/members/:userId', async function (req, res) {
    try {
        const groupId = req.params.id;
        const userId = req.params.userId;
        const actorId = getActorId(req);

        if (process.env.NODE_ENV === 'development') {
            const groups = readDevGroups();
            const group = groups.find(g => g.id === groupId);
            if (!group) return res.status(404).json({ error: 'Assessment group not found' });

            const memberIdx = (group.members || []).findIndex(m => m.userId === userId);
            if (memberIdx === -1) {
                return res.status(404).json({ error: 'Member not found in group' });
            }

            const removed = group.members[memberIdx];
            group.members.splice(memberIdx, 1);
            group.updatedAt = new Date().toISOString();
            writeDevGroups(groups);

            await logActivity(actorId, ACTIONS.GROUP_REMOVE_MEMBER, {
                groupId,
                groupName: group.name,
                targetUserId: userId,
                targetUserEmail: removed.email,
            }, req);

            return res.json({ success: true });
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('AssessmentGroups', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: groupId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Assessment group not found' });
        }

        const group = results[0];
        const memberIdx = (group.members || []).findIndex(m => m.userId === userId);
        if (memberIdx === -1) {
            return res.status(404).json({ error: 'Member not found in group' });
        }

        const removed = group.members[memberIdx];
        group.members.splice(memberIdx, 1);
        group.updatedAt = new Date().toISOString();

        await cosmosManager.upsertDocument('AssessmentGroups', groupId, group);

        await logActivity(actorId, ACTIONS.GROUP_REMOVE_MEMBER, {
            groupId,
            groupName: group.name,
            targetUserId: userId,
            targetUserEmail: removed.email,
        }, req);

        res.json({ success: true });
    } catch (error) {
        logger.error('Error removing group member', withReq(req, { groupId: req.params.id, userId: req.params.userId, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to remove group member' });
    }
});

// ─── GET /:id/metrics — aggregate metrics for the group ─────────────────

router.get('/:id/metrics', async function (req, res) {
    try {
        const groupId = req.params.id;

        if (process.env.NODE_ENV === 'development') {
            const groups = readDevGroups();
            const group = groups.find(g => g.id === groupId);
            if (!group) return res.status(404).json({ error: 'Assessment group not found' });
            return res.json(computeMetrics(group));
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('AssessmentGroups', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: groupId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Assessment group not found' });
        }

        res.json(computeMetrics(results[0]));
    } catch (error) {
        logger.error('Error getting group metrics', withReq(req, { groupId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to get group metrics' });
    }
});

module.exports = router;
