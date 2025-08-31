// User information API route
// Provides authenticated user information including roles for RBAC
const express = require('express');
const router = express.Router();

// Get current user information
router.get('/', (req, res) => {
    console.log('🔐 User API: Request for user information');
    
    // Check if user is authenticated
    if (!req.user) {
        console.log('🔐 User API: No authenticated user found');
        return res.status(401).json({ 
            error: 'Not authenticated',
            message: 'User must be authenticated to access this endpoint'
        });
    }
    
    console.log('🔐 User API: Authenticated user found:', {
        displayName: req.user.displayName,
        upn: req.user._json?.upn || req.user.emails?.[0]?.value,
        roles: req.user.roles || req.user._json?.roles || []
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
