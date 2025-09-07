// User information API route
// Provides authenticated user information including roles for RBAC
const express = require('express');
const router = express.Router();

// Get current user information
router.get('/', (req, res) => {
    console.log('🔐 User API: Request for user information');
    console.log('🔐 User API: Request headers:', {
        authorization: req.headers.authorization ? 'Bearer ***' : 'No auth header',
        userAgent: req.headers['user-agent'],
        contentType: req.headers['content-type']
    });
    
    // Check if user is authenticated
    if (!req.user) {
        console.log('🔐 User API: No authenticated user found');
        console.log('🔐 User API: Request object keys:', Object.keys(req));
        console.log('🔐 User API: Session info:', req.session ? 'Has session' : 'No session');
        return res.status(401).json({ 
            error: 'Not authenticated',
            message: 'User must be authenticated to access this endpoint'
        });
    }
    
    console.log('🔐 User API: Authenticated user found');
    console.log('🔐 User API: User object structure:', {
        hasDisplayName: !!req.user.displayName,
        hasEmails: !!req.user.emails,
        hasJson: !!req.user._json,
        hasRoles: !!req.user.roles,
        userKeys: Object.keys(req.user),
        jsonKeys: req.user._json ? Object.keys(req.user._json) : []
    });
    console.log('🔐 User API: User details:', {
        displayName: req.user.displayName,
        upn: req.user._json?.upn || req.user.emails?.[0]?.value,
        roles: req.user.roles || req.user._json?.roles || [],
        fullUserJson: JSON.stringify(req.user._json, null, 2)
    });
    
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
    
    // Log the response for debugging
    console.log('🔐 User API: Sending user information:', {
        id: userInfo.id,
        displayName: userInfo.displayName,
        upn: userInfo.upn,
        rolesCount: userInfo.roles.length,
        roles: userInfo.roles
    });
    
    res.json(userInfo);
});

module.exports = router;
