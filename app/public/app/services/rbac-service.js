// Role-based Access Control (RBAC) Service for COECheck
// Handles app roles from Azure AD and provides authorization methods
(function () {
    'use strict';

    angular
        .module('app')
        .factory('rbacService', ['$window', '$http', '$q', 'msalAuthService', function($window, $http, $q, msalAuthService) {
            
            // App roles defined in Azure AD
            var APP_ROLES = {
                ADMIN: 'Assessment.Admin',
                CONTRIBUTOR: 'Assessment.Contributor', 
                READER: 'Assessment.Reader'
            };
            
            // Service state
            var userRoles = [];
            var isInitialized = false;
            
            /**
             * Initialize RBAC service and load user roles
             */
            function initialize() {
                if (isInitialized) {
                    console.log('🔐 RBAC Service: Already initialized, skipping...');
                    return $q.resolve();
                }
                
                console.log('🔐 RBAC Service: Initializing role-based access control...');
                
                return loadUserRoles().then(function(roles) {
                    userRoles = roles || [];
                    isInitialized = true;
                    
                    console.log('🔐 RBAC Service: Initialization complete', {
                        userRoles: userRoles,
                        hasAdminRole: hasRole(APP_ROLES.ADMIN),
                        hasContributorRole: hasRole(APP_ROLES.CONTRIBUTOR),
                        hasReaderRole: hasRole(APP_ROLES.READER)
                    });
                    
                    return userRoles;
                }).catch(function(error) {
                    console.error('🔐 RBAC Service: Failed to initialize:', error);
                    // In case of error, default to reader role for graceful degradation
                    userRoles = [APP_ROLES.READER];
                    isInitialized = true;
                    return userRoles;
                });
            }
            
            /**
             * Load user roles from the backend or MSAL token
             */
            function loadUserRoles() {
                console.log('🔐 RBAC Service: Starting role loading process...');
                
                // First try to get roles from the backend /api/user endpoint
                return $http.get('/api/user').then(function(response) {
                    console.log('🔐 RBAC Service: Backend /api/user SUCCESS:', {
                        status: response.status,
                        data: response.data,
                        hasRoles: !!(response.data && response.data.roles),
                        roleCount: response.data && response.data.roles ? response.data.roles.length : 0,
                        roles: response.data && response.data.roles ? response.data.roles : 'none'
                    });
                    
                    if (response.data && response.data.roles && response.data.roles.length > 0) {
                        console.log('🔐 RBAC Service: Using backend roles:', response.data.roles);
                        return response.data.roles;
                    }
                    
                    console.log('🔐 RBAC Service: No valid roles from backend, trying MSAL token...');
                    // If no roles from backend, try to extract from MSAL token
                    return extractRolesFromMSAL();
                }).catch(function(error) {
                    console.warn('🔐 RBAC Service: Backend /api/user FAILED:', {
                        status: error.status,
                        statusText: error.statusText,
                        data: error.data,
                        message: error.message,
                        fallbackToMSAL: true
                    });
                    console.log('🔐 RBAC Service: Falling back to MSAL token extraction...');
                    return extractRolesFromMSAL();
                });
            }
            
            /**
             * Extract roles from MSAL token claims
             */
        function extractRolesFromMSAL() {
                var userInfo = msalAuthService.getUserInfo();
                
                // In development mode, assign default roles
                if (!userInfo || userInfo.upn === 'dev.user@example.com') {
                    console.log('🔐 RBAC Service: Development mode fallback - assigning READER role');
                    // Be conservative by default in development; backend /api/user will provide real roles
                    return [APP_ROLES.READER];
                }
                
                console.log('🔐 RBAC Service: Extracting roles from MSAL user info:', userInfo);
                
                // Extract roles from token claims - same logic as debug info
                if (userInfo.idTokenClaims && userInfo.idTokenClaims.roles) {
                    console.log('🔐 RBAC Service: Roles found in idTokenClaims.roles:', userInfo.idTokenClaims.roles);
                    return userInfo.idTokenClaims.roles;
                } else if (userInfo.roles) {
                    console.log('🔐 RBAC Service: Roles found in userInfo.roles:', userInfo.roles);
                    return userInfo.roles;
                }
                
                // Also check for app roles in different locations
                if (userInfo.idTokenClaims && userInfo.idTokenClaims.app_roles) {
                    console.log('🔐 RBAC Service: Roles found in idTokenClaims.app_roles:', userInfo.idTokenClaims.app_roles);
                    return userInfo.idTokenClaims.app_roles;
                }
                
                // Default to reader role if no roles found
                console.log('🔐 RBAC Service: No roles found in token, defaulting to reader');
                return [APP_ROLES.READER];
            }
            
            /**
             * Check if user has a specific role
             */
            function hasRole(role) {
                if (!isInitialized) {
                    console.warn('🔐 RBAC Service: hasRole() called before initialization!', {
                        requestedRole: role,
                        isInitialized: isInitialized,
                        userRoles: userRoles
                    });
                    return false;
                }
                
                var hasRoleResult = userRoles.includes(role);
                console.log('🔐 RBAC Service: Role check:', {
                    requestedRole: role,
                    userRoles: userRoles,
                    hasRole: hasRoleResult
                });
                
                return hasRoleResult;
            }
            
            /**
             * Check if user has any of the specified roles
             */
            function hasAnyRole(roles) {
                if (!isInitialized) {
                    console.warn('🔐 RBAC Service: hasAnyRole() called before initialization!', {
                        requestedRoles: roles,
                        isInitialized: isInitialized,
                        userRoles: userRoles
                    });
                    return false;
                }
                
                if (!roles || !Array.isArray(roles)) {
                    console.warn('🔐 RBAC Service: hasAnyRole() called with invalid roles:', roles);
                    return false;
                }
                
                var hasAnyResult = roles.some(function(role) {
                    return userRoles.includes(role);
                });
                
                console.log('🔐 RBAC Service: Any role check:', {
                    requestedRoles: roles,
                    userRoles: userRoles,
                    hasAnyRole: hasAnyResult
                });
                
                return hasAnyResult;
            }
            
            /**
             * Get user's highest privilege level
             */
            function getUserPrivilegeLevel() {
                console.log('🔐 RBAC Service: Calculating privilege level...', {
                    userRoles: userRoles,
                    isInitialized: isInitialized,
                    roleConstants: {
                        ADMIN: APP_ROLES.ADMIN,
                        CONTRIBUTOR: APP_ROLES.CONTRIBUTOR,
                        READER: APP_ROLES.READER
                    }
                });
                
                var hasAdmin = hasRole(APP_ROLES.ADMIN);
                var hasContributor = hasRole(APP_ROLES.CONTRIBUTOR);
                var hasReader = hasRole(APP_ROLES.READER);
                
                console.log('🔐 RBAC Service: Role checks:', {
                    hasAdmin: hasAdmin,
                    hasContributor: hasContributor,
                    hasReader: hasReader
                });
                
                if (hasAdmin) {
                    console.log('🔐 RBAC Service: Privilege level = ADMIN');
                    return 'admin';
                } else if (hasContributor) {
                    console.log('🔐 RBAC Service: Privilege level = CONTRIBUTOR');
                    return 'contributor';
                } else if (hasReader) {
                    console.log('🔐 RBAC Service: Privilege level = READER');
                    return 'reader';
                } else {
                    console.log('🔐 RBAC Service: Privilege level = NONE (no matching roles)');
                    return 'none';
                }
            }
            
            /**
             * Authorization checks for specific actions
             */
            function canCreateAssessment() {
                return hasAnyRole([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
            }
            
            function canEditAssessment() {
                return hasAnyRole([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
            }
            
            function canDeleteAssessment() {
                return hasRole(APP_ROLES.ADMIN);
            }
            
            function canViewAssessment() {
                return hasAnyRole([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR, APP_ROLES.READER]);
            }
            
            function canManageUsers() {
                return hasRole(APP_ROLES.ADMIN);
            }
            
            function canExportData() {
                return hasAnyRole([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
            }
            
            // Public API
            return {
                // Initialization
                initialize: initialize,
                
                // Role constants
                ROLES: APP_ROLES,
                
                // Role checking
                hasRole: hasRole,
                hasAnyRole: hasAnyRole,
                getUserRoles: function() { return userRoles.slice(); }, // Return copy
                getUserPrivilegeLevel: getUserPrivilegeLevel,
                
                // Authorization methods
                canCreateAssessment: canCreateAssessment,
                canEditAssessment: canEditAssessment,
                canDeleteAssessment: canDeleteAssessment,
                canViewAssessment: canViewAssessment,
                canManageUsers: canManageUsers,
                canExportData: canExportData,
                
                // Utility methods
                isInitialized: function() { return isInitialized; },
                refresh: function() {
                    isInitialized = false;
                    userRoles = [];
                    return initialize();
                }
            };
        }]);
})();
