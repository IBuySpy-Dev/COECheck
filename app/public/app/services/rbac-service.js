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
                // First try to get roles from the backend /api/user endpoint
                return $http.get('/api/user').then(function(response) {
                    console.log('🔐 RBAC Service: User data from backend:', response.data);
                    
                    if (response.data && response.data.roles) {
                        return response.data.roles;
                    }
                    
                    // If no roles from backend, try to extract from MSAL token
                    return extractRolesFromMSAL();
                }).catch(function(error) {
                    console.warn('🔐 RBAC Service: Backend user endpoint failed, trying MSAL:', error);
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
                
                // Try to get roles from the access token
                if ($window.msal && $window.msal.PublicClientApplication) {
                    try {
                        var msalInstance = new $window.msal.PublicClientApplication({
                            auth: { clientId: msalAuthService.getClientId() }
                        });
                        
                        var account = msalInstance.getActiveAccount();
                        if (account && account.idTokenClaims && account.idTokenClaims.roles) {
                            console.log('🔐 RBAC Service: Roles found in MSAL token:', account.idTokenClaims.roles);
                            return account.idTokenClaims.roles;
                        }
                    } catch (error) {
                        console.warn('🔐 RBAC Service: Error extracting roles from MSAL:', error);
                    }
                }
                
                // Default to reader role if no roles found
                console.log('🔐 RBAC Service: No roles found, defaulting to reader');
                return [APP_ROLES.READER];
            }
            
            /**
             * Check if user has a specific role
             */
            function hasRole(role) {
                if (!isInitialized) {
                    console.warn('🔐 RBAC Service: Not initialized, checking role:', role);
                    return false;
                }
                return userRoles.includes(role);
            }
            
            /**
             * Check if user has any of the specified roles
             */
            function hasAnyRole(roles) {
                if (!isInitialized) {
                    return false;
                }
                return roles.some(role => userRoles.includes(role));
            }
            
            /**
             * Get user's highest privilege level
             */
            function getUserPrivilegeLevel() {
                if (hasRole(APP_ROLES.ADMIN)) {
                    return 'admin';
                } else if (hasRole(APP_ROLES.CONTRIBUTOR)) {
                    return 'contributor';
                } else if (hasRole(APP_ROLES.READER)) {
                    return 'reader';
                } else {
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
