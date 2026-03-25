//TODO: Move the roles to a centralized config file or environment variables for easier management and to avoid hardcoding values in the codebase. This will also allow for dynamic role management without code changes.
// Role-based authorization middleware for API endpoints
// Provides middleware functions to check user roles and permissions

const { logger, withReq } = require('../utility/logger');

// App role definitions (must match Azure AD app registration)
const APP_ROLES = {
    PLATFORM_ADMIN: 'Platform.Admin',
    ADMIN: 'Assessment.Admin',
    AUTHOR: 'Assessment.Author',
    CONTRIBUTOR: 'Assessment.Contributor',
    READER: 'Assessment.Reader'
};

/**
 * Check if user has any of the required roles
 */
function hasAnyRole(userRoles, requiredRoles) {
    if (!userRoles || !Array.isArray(userRoles)) {
        return false;
    }
    
    if (!requiredRoles || !Array.isArray(requiredRoles)) {
        return false;
    }
    
    return requiredRoles.some(role => userRoles.includes(role));
}

/**
 * Get user roles from request object
 */
function getUserRoles(req) {
    if (!req.user) {
        return [];
    }
    
    // Try different locations for roles
    return req.user.roles || req.user._json?.roles || [];
}

/**
 * Generic role authorization middleware
 */
function requireRoles(requiredRoles) {
    return function(req, res, next) {
        logger.info('Checking roles for endpoint', withReq(req, { endpoint: req.originalUrl }));
        
        // Get user roles
        const userRoles = getUserRoles(req);
        
        // Check if user has any of the required roles
        if (hasAnyRole(userRoles, requiredRoles)) {
            logger.info('Authorization granted', withReq(req, { userRoles, requiredRoles }));
            return next();
        } else {
            logger.warn('Authorization denied - insufficient roles', withReq(req, { userRoles, requiredRoles }));
            return res.status(403).json({
                error: 'Insufficient permissions',
                message: 'User does not have the required role(s) to access this resource',
                requiredRoles: requiredRoles,
                userRoles: userRoles
            });
        }
    };
}

/**
 * Specific authorization middleware functions
 */

// Platform admin only (infrastructure, identity, break-glass)
function requirePlatformAdmin(req, res, next) {
    return requireRoles([APP_ROLES.PLATFORM_ADMIN])(req, res, next);
}

// Assessment admin or platform admin
function requireAdmin(req, res, next) {
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN])(req, res, next);
}

// Author, admin, or platform admin (assessment type authoring)
function requireAuthor(req, res, next) {
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN, APP_ROLES.AUTHOR])(req, res, next);
}

// Admin, author, or contributor access
function requireContributor(req, res, next) {
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN, APP_ROLES.AUTHOR, APP_ROLES.CONTRIBUTOR])(req, res, next);
}

// Any authenticated user with app role
function requireReader(req, res, next) {
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN, APP_ROLES.AUTHOR, APP_ROLES.CONTRIBUTOR, APP_ROLES.READER])(req, res, next);
}

/**
 * Specific permission checks
 */
function canCreateAssessment(req, res, next) {
    logger.info('Checking assessment creation permission', withReq(req));
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN, APP_ROLES.AUTHOR, APP_ROLES.CONTRIBUTOR])(req, res, next);
}

function canEditAssessment(req, res, next) {
    logger.info('Checking assessment edit permission', withReq(req));
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN, APP_ROLES.AUTHOR, APP_ROLES.CONTRIBUTOR])(req, res, next);
}

function canDeleteAssessment(req, res, next) {
    logger.info('Checking assessment delete permission', withReq(req));
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN])(req, res, next);
}

function canViewAssessment(req, res, next) {
    logger.info('Checking assessment view permission', withReq(req));
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN, APP_ROLES.AUTHOR, APP_ROLES.CONTRIBUTOR, APP_ROLES.READER])(req, res, next);
}

function canManageUsers(req, res, next) {
    logger.info('Checking user management permission', withReq(req));
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN])(req, res, next);
}

function canExportData(req, res, next) {
    logger.info('Checking data export permission', withReq(req));
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN, APP_ROLES.AUTHOR, APP_ROLES.CONTRIBUTOR])(req, res, next);
}

function canAuthorTypes(req, res, next) {
    logger.info('Checking assessment type authoring permission', withReq(req));
    return requireRoles([APP_ROLES.PLATFORM_ADMIN, APP_ROLES.ADMIN, APP_ROLES.AUTHOR])(req, res, next);
}

module.exports = {
    // Role constants
    APP_ROLES,
    
    // Generic middleware
    requireRoles,
    
    // Role-based middleware
    requirePlatformAdmin,
    requireAdmin,
    requireAuthor,
    requireContributor,
    requireReader,
    
    // Permission-based middleware
    canCreateAssessment,
    canEditAssessment,
    canDeleteAssessment,
    canViewAssessment,
    canManageUsers,
    canExportData,
    canAuthorTypes,
    
    // Utility functions
    hasAnyRole,
    getUserRoles
};
