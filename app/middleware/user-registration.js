/**
 * Auto-registration middleware for NextRung
 * Checks if the authenticated user exists in the Users collection.
 * If not, creates a new user record. Updates lastLogin on each request.
 * Uses in-memory cache to avoid DB lookups on every request.
 */

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { logActivity, ACTIONS } = require('../utility/activity-logger');
const { logger } = require('../utility/logger');

// In-memory cache: userId -> { lastChecked }
const userCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const DEV_USERS_PATH = path.join(__dirname, '../config/dev-fallback/coecheck/data/users.json');

/**
 * Extract user info from the request object
 */
function extractUserInfo(req) {
    if (!req.user) return null;

    const id = req.user._json?.oid || req.user.id || null;
    const displayName = req.user.displayName || 'Unknown User';
    const email = req.user._json?.upn || req.user.emails?.[0]?.value || '';
    const roles = req.user.roles || req.user._json?.roles || ['Assessment.Reader'];

    return { id, displayName, email, roles };
}

/**
 * Middleware function
 */
function userRegistration(req, res, next) {
    // Only process authenticated requests
    const userInfo = extractUserInfo(req);
    if (!userInfo || !userInfo.id) {
        return next();
    }

    // Check cache
    const cached = userCache.get(userInfo.id);
    if (cached && (Date.now() - cached.lastChecked) < CACHE_TTL_MS) {
        return next();
    }

    // Process async but don't block the request
    processRegistration(userInfo, req).catch(err => {
        logger.error('User registration error', { error: err.message });
    });

    // Update cache immediately to prevent duplicate work
    userCache.set(userInfo.id, { lastChecked: Date.now() });

    return next();
}

async function processRegistration(userInfo, req) {
    if (process.env.NODE_ENV === 'development') {
        await processDevRegistration(userInfo, req);
    } else {
        await processCosmosRegistration(userInfo, req);
    }
}

async function processDevRegistration(userInfo, req) {
    let users = [];
    if (fs.existsSync(DEV_USERS_PATH)) {
        users = JSON.parse(fs.readFileSync(DEV_USERS_PATH, 'utf8'));
    }

    const existing = users.find(u => u.id === userInfo.id);
    const now = new Date().toISOString();

    if (!existing) {
        const newUser = {
            id: userInfo.id,
            displayName: userInfo.displayName,
            email: userInfo.email,
            role: userInfo.roles[0] || 'Assessment.Reader',
            status: 'active',
            firstLogin: now,
            lastLogin: now,
            created: now,
        };
        users.push(newUser);
        fs.writeFileSync(DEV_USERS_PATH, JSON.stringify(users, null, 2));

        await logActivity(userInfo.id, ACTIONS.USER_REGISTER, {
            displayName: userInfo.displayName,
            email: userInfo.email,
        }, req);
    } else {
        existing.lastLogin = now;
        fs.writeFileSync(DEV_USERS_PATH, JSON.stringify(users, null, 2));
    }
}

async function processCosmosRegistration(userInfo, req) {
    try {
        const data = require('../config/data');
        const client = await data.docDbClient();
        const collLink = `dbs/${data.db}/colls/Users`;

        const querySpec = {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: userInfo.id }],
        };
        const result = await client.queryDocuments(collLink, querySpec).toArrayAsync();
        const now = new Date().toISOString();

        if (result.feed.length === 0) {
            const newUser = {
                id: userInfo.id,
                displayName: userInfo.displayName,
                email: userInfo.email,
                role: userInfo.roles[0] || 'Assessment.Reader',
                status: 'active',
                firstLogin: now,
                lastLogin: now,
                created: now,
            };
            await client.createDocumentAsync(collLink, newUser);

            await logActivity(userInfo.id, ACTIONS.USER_REGISTER, {
                displayName: userInfo.displayName,
                email: userInfo.email,
            }, req);
        } else {
            const user = result.feed[0];
            user.lastLogin = now;
            await client.upsertDocumentAsync(collLink, user);
        }
    } catch (error) {
        logger.error('Cosmos user registration error', { error: error.message });
    }
}

module.exports = userRegistration;
