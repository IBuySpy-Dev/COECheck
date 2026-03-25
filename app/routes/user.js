// User information API route
// Provides authenticated user information including roles for RBAC
const express = require('express');
const router = express.Router();
const { logger, withReq } = require('../utility/logger');

// Get current user information
router.get('/', (req, res) => {
    logger.info('User info requested', withReq(req));
    
    // Check if user is authenticated
    if (!req.user) {
        logger.warn('No authenticated user found', withReq(req));
        return res.status(401).json({ 
            error: 'Not authenticated',
            message: 'User must be authenticated to access this endpoint'
        });
    }
    
    logger.info('Authenticated user found', withReq(req, { displayName: req.user.displayName, hasRoles: !!req.user.roles }));
    
    // Extract user information
    const userInfo = {
        id: req.user._json?.oid || 'unknown',
        displayName: req.user.displayName || 'Unknown User',
        upn: req.user._json?.upn || req.user.emails?.[0]?.value || 'unknown@example.com',
        email: req.user.emails?.[0]?.value || req.user._json?.upn || 'unknown@example.com',
        roles: req.user.roles || req.user._json?.roles || [],
        profile: {
            upn: req.user._json?.upn || req.user.emails?.[0]?.value || 'unknown@example.com',
            name: req.user.displayName || 'Unknown User',
            roles: req.user.roles || req.user._json?.roles || []
        }
    };
    
    logger.info('Sending user information', withReq(req, { userId: userInfo.id, rolesCount: userInfo.roles.length }));
    
    res.json(userInfo);
});

module.exports = router;
