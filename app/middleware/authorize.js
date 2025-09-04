// Role-based authorization middleware for API endpoints
// Provides middleware functions to check user roles and permissions
const { logger, withReq } = require('../utility/logger');

// App role definitions (must match Azure AD app registration)
const APP_ROLES = {
    ADMIN: 'Assessment.Admin',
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
        logger.debug(' Authorization: Checking roles for endpoint:', req.originalUrl);
        
        // Get user roles
        const userRoles = getUserRoles(req);
        
        logger.debug(' Authorization: User roles:', userRoles);
        logger.debug(' Authorization: Required roles:', requiredRoles);
        
        // Check if user has any of the required roles
        if (hasAnyRole(userRoles, requiredRoles)) {
            logger.debug(' Authorization: Access granted');
            return next();
        } else {
            logger.debug(' Authorization: Access denied - insufficient roles');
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

// Admin only access
function requireAdmin(req, res, next) {
    return requireRoles([APP_ROLES.ADMIN])(req, res, next);
}

// Admin or Contributor access
function requireContributor(req, res, next) {
    return requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR])(req, res, next);
}

// Any authenticated user with app role
function requireReader(req, res, next) {
    return requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR, APP_ROLES.READER])(req, res, next);
}

/**
 * Specific permission checks
 */
function canCreateAssessment(req, res, next) {
    logger.debug(' Authorization: Checking assessment creation permission');
    return requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR])(req, res, next);
}

function canEditAssessment(req, res, next) {
    logger.debug(' Authorization: Checking assessment edit permission');
    return requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR])(req, res, next);
}

function canDeleteAssessment(req, res, next) {
    logger.debug(' Authorization: Checking assessment delete permission');
    return requireRoles([APP_ROLES.ADMIN])(req, res, next);
}

function canViewAssessment(req, res, next) {
    logger.debug(' Authorization: Checking assessment view permission');
    return requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR, APP_ROLES.READER])(req, res, next);
}

function canManageUsers(req, res, next) {
    logger.debug(' Authorization: Checking user management permission');
    return requireRoles([APP_ROLES.ADMIN])(req, res, next);
}

function canExportData(req, res, next) {
    logger.debug(' Authorization: Checking data export permission');
    return requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR])(req, res, next);
}

module.exports = {
    // Role constants
    APP_ROLES,
    
    // Generic middleware
    requireRoles,
    
    // Role-based middleware
    requireAdmin,
    requireContributor,
    requireReader,
    
    // Permission-based middleware
    canCreateAssessment,
    canEditAssessment,
    canDeleteAssessment,
    canViewAssessment,
    canManageUsers,
    canExportData,
    
    // Utility functions
    hasAnyRole,
    getUserRoles
};
