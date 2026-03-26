/**
 * Admin team management routes for NextRung
 * Provides endpoints for creating teams, managing members, and CRUD operations.
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { logActivity, ACTIONS } = require('../utility/activity-logger');
const { logger, withReq } = require('../utility/logger');

const DEV_TEAMS_PATH = path.join(__dirname, '../config/dev-fallback/coecheck/data/teams.json');

// ─── Helpers ────────────────────────────────────────────────────────────

function readDevTeams() {
    if (!fs.existsSync(DEV_TEAMS_PATH)) return [];
    return JSON.parse(fs.readFileSync(DEV_TEAMS_PATH, 'utf8'));
}

function writeDevTeams(teams) {
    fs.writeFileSync(DEV_TEAMS_PATH, JSON.stringify(teams, null, 2));
}

function getActorId(req) {
    return req.user?._json?.oid || req.user?.id || 'unknown';
}

// ─── GET / — list all teams ─────────────────────────────────────────────

router.get('/', async function (req, res) {
    try {
        if (process.env.NODE_ENV === 'development') {
            const teams = readDevTeams();
            return res.json(teams.map(t => ({
                id: t.id,
                name: t.name,
                description: t.description,
                memberCount: (t.members || []).length,
                createdBy: t.createdBy,
                createdAt: t.createdAt,
                updatedAt: t.updatedAt,
            })));
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('Teams', {
            query: 'SELECT c.id, c.name, c.description, ARRAY_LENGTH(c.members) AS memberCount, c.createdBy, c.createdAt, c.updatedAt FROM c',
            parameters: [],
        });

        res.json(results);
    } catch (error) {
        logger.error('Error listing teams', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to list teams' });
    }
});

// ─── POST / — create a new team ─────────────────────────────────────────

router.post('/', async function (req, res) {
    try {
        const { name, description } = req.body;

        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Team name is required' });
        }

        const actorId = getActorId(req);
        const now = new Date().toISOString();
        const newTeam = {
            id: crypto.randomUUID(),
            name: name.trim(),
            description: (description || '').trim(),
            members: [],
            createdBy: actorId,
            createdAt: now,
            updatedAt: now,
        };

        if (process.env.NODE_ENV === 'development') {
            const teams = readDevTeams();
            teams.push(newTeam);
            writeDevTeams(teams);

            await logActivity(actorId, ACTIONS.TEAM_CREATE, {
                teamId: newTeam.id,
                teamName: newTeam.name,
            }, req);

            return res.status(201).json(newTeam);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();
        await cosmosManager.upsertDocument('Teams', newTeam.id, newTeam);

        await logActivity(actorId, ACTIONS.TEAM_CREATE, {
            teamId: newTeam.id,
            teamName: newTeam.name,
        }, req);

        res.status(201).json(newTeam);
    } catch (error) {
        logger.error('Error creating team', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to create team' });
    }
});

// ─── GET /:id — get team with members ───────────────────────────────────

router.get('/:id', async function (req, res) {
    try {
        const teamId = req.params.id;

        if (process.env.NODE_ENV === 'development') {
            const teams = readDevTeams();
            const team = teams.find(t => t.id === teamId);
            if (!team) return res.status(404).json({ error: 'Team not found' });
            return res.json(team);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('Teams', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: teamId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Team not found' });
        }

        res.json(results[0]);
    } catch (error) {
        logger.error('Error getting team', withReq(req, { teamId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to get team' });
    }
});

// ─── PUT /:id — update team name/description ────────────────────────────

router.put('/:id', async function (req, res) {
    try {
        const teamId = req.params.id;
        const { name, description } = req.body;
        const actorId = getActorId(req);

        if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
            return res.status(400).json({ error: 'Team name cannot be empty' });
        }

        if (process.env.NODE_ENV === 'development') {
            const teams = readDevTeams();
            const team = teams.find(t => t.id === teamId);
            if (!team) return res.status(404).json({ error: 'Team not found' });

            if (name !== undefined) team.name = name.trim();
            if (description !== undefined) team.description = description.trim();
            team.updatedAt = new Date().toISOString();
            writeDevTeams(teams);

            await logActivity(actorId, ACTIONS.TEAM_UPDATE, {
                teamId,
                teamName: team.name,
            }, req);

            return res.json(team);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('Teams', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: teamId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Team not found' });
        }

        const team = results[0];
        if (name !== undefined) team.name = name.trim();
        if (description !== undefined) team.description = description.trim();
        team.updatedAt = new Date().toISOString();

        await cosmosManager.upsertDocument('Teams', teamId, team);

        await logActivity(actorId, ACTIONS.TEAM_UPDATE, {
            teamId,
            teamName: team.name,
        }, req);

        res.json(team);
    } catch (error) {
        logger.error('Error updating team', withReq(req, { teamId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update team' });
    }
});

// ─── DELETE /:id — delete team ──────────────────────────────────────────

router.delete('/:id', async function (req, res) {
    try {
        const teamId = req.params.id;
        const actorId = getActorId(req);

        if (process.env.NODE_ENV === 'development') {
            const teams = readDevTeams();
            const idx = teams.findIndex(t => t.id === teamId);
            if (idx === -1) return res.status(404).json({ error: 'Team not found' });

            const deleted = teams[idx];
            teams.splice(idx, 1);
            writeDevTeams(teams);

            await logActivity(actorId, ACTIONS.TEAM_DELETE, {
                teamId,
                teamName: deleted.name,
            }, req);

            return res.json({ success: true });
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('Teams', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: teamId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Team not found' });
        }

        const deleted = results[0];
        await cosmosManager.deleteDocument('Teams', teamId);

        await logActivity(actorId, ACTIONS.TEAM_DELETE, {
            teamId,
            teamName: deleted.name,
        }, req);

        res.json({ success: true });
    } catch (error) {
        logger.error('Error deleting team', withReq(req, { teamId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to delete team' });
    }
});

// ─── POST /:id/members — add member to team ────────────────────────────

router.post('/:id/members', async function (req, res) {
    try {
        const teamId = req.params.id;
        const { userId } = req.body;
        const actorId = getActorId(req);

        if (!userId || typeof userId !== 'string') {
            return res.status(400).json({ error: 'userId is required' });
        }

        if (process.env.NODE_ENV === 'development') {
            const teams = readDevTeams();
            const team = teams.find(t => t.id === teamId);
            if (!team) return res.status(404).json({ error: 'Team not found' });

            if ((team.members || []).some(m => m.userId === userId)) {
                return res.status(409).json({ error: 'User is already a member of this team' });
            }

            // Look up user details from users.json
            const usersPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/users.json');
            let userInfo = { userId, displayName: userId, email: '' };
            if (fs.existsSync(usersPath)) {
                const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
                const found = users.find(u => u.id === userId);
                if (found) {
                    userInfo = { userId: found.id, displayName: found.displayName, email: found.email };
                }
            }

            const member = {
                ...userInfo,
                joinedAt: new Date().toISOString(),
            };

            team.members = team.members || [];
            team.members.push(member);
            team.updatedAt = new Date().toISOString();
            writeDevTeams(teams);

            await logActivity(actorId, ACTIONS.TEAM_MEMBER_ADD, {
                teamId,
                teamName: team.name,
                targetUserId: userId,
                targetUserName: userInfo.displayName,
            }, req);

            return res.status(201).json(member);
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('Teams', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: teamId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Team not found' });
        }

        const team = results[0];
        if ((team.members || []).some(m => m.userId === userId)) {
            return res.status(409).json({ error: 'User is already a member of this team' });
        }

        const member = {
            userId,
            displayName: userId,
            email: '',
            joinedAt: new Date().toISOString(),
        };

        team.members = team.members || [];
        team.members.push(member);
        team.updatedAt = new Date().toISOString();

        await cosmosManager.upsertDocument('Teams', teamId, team);

        await logActivity(actorId, ACTIONS.TEAM_MEMBER_ADD, {
            teamId,
            teamName: team.name,
            targetUserId: userId,
        }, req);

        res.status(201).json(member);
    } catch (error) {
        logger.error('Error adding team member', withReq(req, { teamId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to add team member' });
    }
});

// ─── DELETE /:id/members/:userId — remove member from team ──────────────

router.delete('/:id/members/:userId', async function (req, res) {
    try {
        const teamId = req.params.id;
        const userId = req.params.userId;
        const actorId = getActorId(req);

        if (process.env.NODE_ENV === 'development') {
            const teams = readDevTeams();
            const team = teams.find(t => t.id === teamId);
            if (!team) return res.status(404).json({ error: 'Team not found' });

            const memberIdx = (team.members || []).findIndex(m => m.userId === userId);
            if (memberIdx === -1) {
                return res.status(404).json({ error: 'Member not found in team' });
            }

            const removed = team.members[memberIdx];
            team.members.splice(memberIdx, 1);
            team.updatedAt = new Date().toISOString();
            writeDevTeams(teams);

            await logActivity(actorId, ACTIONS.TEAM_MEMBER_REMOVE, {
                teamId,
                teamName: team.name,
                targetUserId: userId,
                targetUserName: removed.displayName,
            }, req);

            return res.json({ success: true });
        }

        // Production: Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        const results = await cosmosManager.queryDocuments('Teams', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: teamId }],
        });

        if (!results || results.length === 0) {
            return res.status(404).json({ error: 'Team not found' });
        }

        const team = results[0];
        const memberIdx = (team.members || []).findIndex(m => m.userId === userId);
        if (memberIdx === -1) {
            return res.status(404).json({ error: 'Member not found in team' });
        }

        const removed = team.members[memberIdx];
        team.members.splice(memberIdx, 1);
        team.updatedAt = new Date().toISOString();

        await cosmosManager.upsertDocument('Teams', teamId, team);

        await logActivity(actorId, ACTIONS.TEAM_MEMBER_REMOVE, {
            teamId,
            teamName: team.name,
            targetUserId: userId,
            targetUserName: removed.displayName,
        }, req);

        res.json({ success: true });
    } catch (error) {
        logger.error('Error removing team member', withReq(req, { teamId: req.params.id, userId: req.params.userId, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to remove team member' });
    }
});

module.exports = router;
