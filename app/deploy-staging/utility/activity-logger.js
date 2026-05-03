/**
 * Activity logging utility for NextRung
 * Logs user actions to Cosmos DB (production) or JSON file (development)
 */

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Activity action types
const ACTIONS = {
    LOGIN: 'LOGIN',
    ROLE_CHANGE: 'ROLE_CHANGE',
    USER_DEACTIVATE: 'USER_DEACTIVATE',
    USER_ACTIVATE: 'USER_ACTIVATE',
    USER_REGISTER: 'USER_REGISTER',
    ASSESSMENT_CREATE: 'ASSESSMENT_CREATE',
    ASSESSMENT_UPDATE: 'ASSESSMENT_UPDATE',
    ASSESSMENT_DELETE: 'ASSESSMENT_DELETE',
    TEAM_CREATE: 'TEAM_CREATE',
    TEAM_UPDATE: 'TEAM_UPDATE',
    TEAM_DELETE: 'TEAM_DELETE',
    TEAM_MEMBER_ADD: 'TEAM_MEMBER_ADD',
    TEAM_MEMBER_REMOVE: 'TEAM_MEMBER_REMOVE',
    GROUP_CREATE: 'GROUP_CREATE',
    GROUP_DELETE: 'GROUP_DELETE',
    GROUP_INVITE: 'GROUP_INVITE',
    GROUP_REMOVE_MEMBER: 'GROUP_REMOVE_MEMBER',
};

const DEV_ACTIVITY_PATH = path.join(__dirname, '../config/dev-fallback/coecheck/data/activity.json');

/**
 * Log an activity event
 * @param {string} userId - The user who performed the action
 * @param {string} action - The action type (from ACTIONS)
 * @param {object} details - Additional details about the action
 * @param {object} req - Express request object (optional, for IP/correlation)
 */
async function logActivity(userId, action, details, req) {
    const record = {
        id: crypto.randomUUID(),
        userId,
        action,
        details: details || {},
        timestamp: new Date().toISOString(),
        correlationId: req?.correlationId || null,
        ip: req?.ip || null,
    };

    try {
        if (process.env.NODE_ENV === 'development') {
            logToDev(record);
        } else {
            await logToCosmos(record);
        }
    } catch (error) {
        console.error('Failed to log activity:', error.message);
        // Activity logging failures should not break the app
    }
}

function logToDev(record) {
    let activities = [];
    if (fs.existsSync(DEV_ACTIVITY_PATH)) {
        activities = JSON.parse(fs.readFileSync(DEV_ACTIVITY_PATH, 'utf8'));
    }
    activities.push(record);
    fs.writeFileSync(DEV_ACTIVITY_PATH, JSON.stringify(activities, null, 2));
}

async function logToCosmos(record) {
    try {
        const data = require('../config/data');
        const client = await data.docDbClient();
        const collLink = `dbs/${data.db}/colls/Activity`;
        await client.createDocumentAsync(collLink, record);
    } catch (error) {
        console.error('Failed to log activity to Cosmos DB:', error.message);
    }
}

/**
 * Get activity records (paginated, filterable)
 */
async function getActivities(options = {}) {
    const { page = 1, pageSize = 50, userId, action, startDate, endDate } = options;

    if (process.env.NODE_ENV === 'development') {
        return getActivitiesFromDev(options);
    }
    return getActivitiesFromCosmos(options);
}

function getActivitiesFromDev({ page = 1, pageSize = 50, userId, action, startDate, endDate }) {
    let activities = [];
    if (fs.existsSync(DEV_ACTIVITY_PATH)) {
        activities = JSON.parse(fs.readFileSync(DEV_ACTIVITY_PATH, 'utf8'));
    }

    // Apply filters
    if (userId) {
        activities = activities.filter(a => a.userId === userId);
    }
    if (action) {
        activities = activities.filter(a => a.action === action);
    }
    if (startDate) {
        activities = activities.filter(a => a.timestamp >= startDate);
    }
    if (endDate) {
        activities = activities.filter(a => a.timestamp <= endDate);
    }

    // Sort by timestamp descending
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const total = activities.length;
    const start = (page - 1) * pageSize;
    const items = activities.slice(start, start + pageSize);

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

async function getActivitiesFromCosmos({ page = 1, pageSize = 50, userId, action, startDate, endDate }) {
    try {
        const data = require('../config/data');
        const client = await data.docDbClient();
        const collLink = `dbs/${data.db}/colls/Activity`;

        let queryFilter = '1=1';
        if (userId) {
            queryFilter += ` AND c.userId='${userId.replace(/'/g, "''")}'`;
        }
        if (action) {
            queryFilter += ` AND c.action='${action.replace(/'/g, "''")}'`;
        }
        if (startDate) {
            queryFilter += ` AND c.timestamp>='${startDate}'`;
        }
        if (endDate) {
            queryFilter += ` AND c.timestamp<='${endDate}'`;
        }

        const countSpec = { query: `SELECT VALUE COUNT(1) FROM c WHERE ${queryFilter}` };
        const countResult = await client.queryDocuments(collLink, countSpec).toArrayAsync();
        const total = countResult.feed[0] || 0;

        const offset = (page - 1) * pageSize;
        const querySpec = {
            query: `SELECT * FROM c WHERE ${queryFilter} ORDER BY c.timestamp DESC OFFSET ${offset} LIMIT ${pageSize}`
        };
        const result = await client.queryDocuments(collLink, querySpec).toArrayAsync();

        return {
            items: result.feed,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize),
        };
    } catch (error) {
        console.error('Failed to get activities from Cosmos DB:', error.message);
        return { items: [], total: 0, page, pageSize, totalPages: 0 };
    }
}

module.exports = {
    logActivity,
    getActivities,
    ACTIONS,
};
