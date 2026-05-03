var express = require('express');
var router = express.Router();
const { logger, withReq } = require('../utility/logger');

/* GET /api/test/auth - Test authentication endpoint */
router.get('/auth', function(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // Check if user is authenticated
    var isAuthenticated = false;
    var userInfo = null;
    
    if (req.user) {
        isAuthenticated = true;
        userInfo = {
            name: req.user.name || req.user.username || 'Unknown User',
            username: req.user.username || req.user.upn || 'unknown@example.com',
            upn: req.user.upn || req.user.username || 'unknown@example.com',
            roles: req.user.roles || []
        };
    }
    
    res.json({
        success: true,
        isAuthenticated: isAuthenticated,
        userInfo: userInfo,
        headers: {
            authorization: req.headers.authorization ? 'Present' : 'Missing',
            userAgent: req.headers['user-agent']
        },
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

/* GET /api/test/rbac - Test RBAC functionality */
router.get('/rbac', function(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    try {
        // Get RBAC data from the user object if available
        var rbacData = {
            success: true,
            isAuthenticated: !!req.user,
            userRoles: [],
            privilegeLevel: null,
            permissions: {},
            userInfo: req.user || null,
            timestamp: new Date().toISOString()
        };
        
        if (req.user) {
            // Extract roles from user object
            rbacData.userRoles = req.user.roles || [];
            
            // Determine privilege level based on roles
            if (rbacData.userRoles.includes('Assessment.Admin') || rbacData.userRoles.includes('User.Admin')) {
                rbacData.privilegeLevel = 'admin';
            } else if (rbacData.userRoles.includes('Assessment.Contributor')) {
                rbacData.privilegeLevel = 'contributor';
            } else {
                rbacData.privilegeLevel = 'reader';
            }
            
            // Determine permissions based on privilege level
            var isAdmin = rbacData.privilegeLevel === 'admin';
            var isContributor = rbacData.privilegeLevel === 'contributor' || isAdmin;
            
            rbacData.permissions = {
                canManageUsers: isAdmin,
                canCreateAssessment: isContributor,
                canEditAssessment: isContributor,
                canDeleteAssessment: isAdmin,
                canExportData: isContributor,
                canViewAssessment: true // All authenticated users can view
            };
        } else {
            rbacData.error = 'User not authenticated';
        }
        
        res.json(rbacData);
        
    } catch (error) {
        logger.error('RBAC test endpoint error', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({
            success: false,
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
            timestamp: new Date().toISOString()
        });
    }
});

/* GET /api/test/msal - Test MSAL configuration */
router.get('/msal', function(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    var msalConfig = {
        success: true,
        environment: process.env.NODE_ENV || 'development',
        msalConfiguration: {
            hasClientId: !!process.env.AAD_CLIENT_ID,
            hasTenantId: !!(process.env.AAD_TENANT_ID || process.env.TENANT_ID),
            hasClientSecret: !!process.env.AAD_CLIENT_SECRET,
            clientId: process.env.AAD_CLIENT_ID ? 'Configured' : 'Missing',
            tenantId: (process.env.AAD_TENANT_ID || process.env.TENANT_ID) ? 'Configured' : 'Missing',
            authority: `https://login.microsoftonline.com/${process.env.AAD_TENANT_ID || process.env.TENANT_ID || 'common'}`
        },
        requestInfo: {
            method: req.method,
            url: req.url,
            headers: {
                authorization: req.headers.authorization ? 'Present' : 'Missing',
                contentType: req.headers['content-type'] || 'Not specified',
                userAgent: req.headers['user-agent']
            }
        },
        timestamp: new Date().toISOString()
    };
    
    res.json(msalConfig);
});

/* POST /api/test/simulate-role - Simulate different roles for testing (development only) */
router.post('/simulate-role', function(req, res) {
    if (process.env.NODE_ENV === 'production') {
        return res.status(403).json({
            success: false,
            error: 'Role simulation is not available in production mode',
            message: 'Use real Azure AD roles in production'
        });
    }
    
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    var { roleType } = req.body;
    var simulatedUser = null;
    
    switch (roleType) {
        case 'admin':
            simulatedUser = {
                name: 'Test Admin User',
                username: 'admin.test@example.com',
                upn: 'admin.test@example.com',
                roles: ['Assessment.Admin', 'User.Admin']
            };
            break;
        case 'contributor':
            simulatedUser = {
                name: 'Test Contributor User',
                username: 'contributor.test@example.com',
                upn: 'contributor.test@example.com',
                roles: ['Assessment.Contributor']
            };
            break;
        case 'reader':
            simulatedUser = {
                name: 'Test Reader User',
                username: 'reader.test@example.com',
                upn: 'reader.test@example.com',
                roles: ['Assessment.Reader']
            };
            break;
        default:
            return res.status(400).json({
                success: false,
                error: 'Invalid role type',
                validRoles: ['admin', 'contributor', 'reader']
            });
    }
    
    // In development, we could store this in session or return it
    res.json({
        success: true,
        message: `Simulated user role: ${roleType}`,
        simulatedUser: simulatedUser,
        note: 'This is a simulation for development testing only',
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
