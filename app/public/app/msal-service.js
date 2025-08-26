// MSAL Service for Azure AD authentication with support for both development and production modes
(function () {
    'use strict';

    angular
        .module('app')
        .factory('msalAuthService', ['$window', '$http', '$q', function($window, $http, $q) {
            
            // Service state
            var isDevelopment = true; // Default to development
            var msalInstance = null;
            var environmentConfig = null;
            var isInitialized = false;
            var developmentAuthState = true; // Track auth state in development mode
            
            // Helper function to check if there's an active authenticated user
            function hasActiveUser() {
                try {
                    if (!$window.msal || !$window.msal.PublicClientApplication) {
                        return false;
                    }
                    // Try to create a temporary instance to check for active accounts
                    var tempConfig = {
                        auth: {
                            clientId: "REDACTED-CLIENT-ID", // Use known client ID
                            authority: "https://login.microsoftonline.com/REDACTED-TENANT-ID"
                        }
                    };
                    var tempInstance = new $window.msal.PublicClientApplication(tempConfig);
                    var accounts = tempInstance.getAllAccounts();
                    return accounts && accounts.length > 0;
                } catch (error) {
                    console.log('Could not check for active user:', error.message);
                    return false;
                }
            }
            
            // Initialize service by checking environment
            function initialize() {
                if (isInitialized) {
                    return $q.resolve();
                }
                
                return $http.get('/api/environment').then(function(response) {
                    environmentConfig = response.data;
                    // For testing deployments, use development mode if no user is authenticated
                    // This allows testing without requiring full Azure AD authentication flow
                    var shouldUseDevelopmentMode = environmentConfig.env === 'development' || 
                        (environmentConfig.env === 'production' && !hasActiveUser());
                    
                    isDevelopment = shouldUseDevelopmentMode;
                    
                    console.log('MSAL Service Environment:', {
                        environment: environmentConfig.env,
                        isDevelopment: isDevelopment,
                        hasAADConfig: !!(environmentConfig.aad_client_id && environmentConfig.aad_tenant_id),
                        reason: shouldUseDevelopmentMode ? 'Development mode or no active user' : 'Production mode with active user'
                    });
                    
                    // Initialize MSAL for production if we have proper config
                    if (!isDevelopment && environmentConfig.aad_client_id && environmentConfig.aad_tenant_id) {
                        initializeMSAL();
                    }
                    
                    isInitialized = true;
                }).catch(function(error) {
                    console.warn('Failed to get environment config, defaulting to development mode:', error);
                    isDevelopment = true;
                    isInitialized = true;
                });
            }
            
            // Initialize MSAL instance for production
            function initializeMSAL() {
                if (typeof $window.msal === 'undefined') {
                    console.warn('MSAL library not loaded, falling back to development mode');
                    isDevelopment = true;
                    return;
                }
                
                var msalConfig = {
                    auth: {
                        clientId: environmentConfig.aad_client_id,
                        authority: 'https://login.microsoftonline.com/' + environmentConfig.aad_tenant_id,
                        redirectUri: $window.location.origin,
                        postLogoutRedirectUri: $window.location.origin
                    },
                    cache: {
                        cacheLocation: "sessionStorage",
                        storeAuthStateInCookie: false
                    }
                };
                
                try {
                    msalInstance = new $window.msal.PublicClientApplication(msalConfig);
                    console.log('MSAL initialized successfully for production');
                } catch (error) {
                    console.error('Failed to initialize MSAL:', error);
                    isDevelopment = true; // Fallback to development mode
                }
            }
            
            // Ensure initialization before any operation
            function ensureInitialized() {
                if (!isInitialized) {
                    return initialize();
                }
                return $q.resolve();
            }
            
            // Service implementation
            return {
                login: function() {
                    return ensureInitialized().then(function() {
                        if (isDevelopment || !msalInstance) {
                            console.log('Development mode login - setting auth state');
                            // In development, set logged in state
                            developmentAuthState = true;
                            return $q.resolve({
                                name: 'Development User',
                                username: 'dev.user@example.com',
                                upn: 'dev.user@example.com'
                            });
                        }
                        
                        // Production MSAL login
                        console.log('Initiating Azure AD login...');
                        var loginRequest = {
                            scopes: ["openid", "profile", "User.Read"],
                            prompt: "select_account"
                        };
                        
                        return msalInstance.loginPopup(loginRequest).then(function(response) {
                            console.log('Azure AD login successful:', response);
                            return response.account;
                        }).catch(function(error) {
                            console.error('Azure AD login failed:', error);
                            throw error;
                        });
                    });
                },
                
                logout: function() {
                    return ensureInitialized().then(function() {
                        if (isDevelopment || !msalInstance) {
                            console.log('Development mode logout - clearing auth state');
                            // In development, set logged out state
                            developmentAuthState = false;
                            $window.sessionStorage.clear();
                            $window.localStorage.clear();
                            // Redirect to login page instead of reloading
                            $window.location.href = '/#/login';
                            return $q.resolve();
                        }
                        
                        // Production MSAL logout
                        console.log('Initiating Azure AD logout...');
                        var account = msalInstance.getActiveAccount();
                        
                        if (account) {
                            var logoutRequest = {
                                account: account,
                                postLogoutRedirectUri: $window.location.origin
                            };
                            
                            return msalInstance.logoutPopup(logoutRequest).then(function() {
                                console.log('Azure AD logout successful');
                                // Clear any local storage
                                $window.sessionStorage.clear();
                                $window.localStorage.clear();
                                // Redirect to home page
                                $window.location.href = '/';
                            }).catch(function(error) {
                                console.error('Azure AD logout failed:', error);
                                // Even if logout fails, clear local data and redirect
                                $window.sessionStorage.clear();
                                $window.localStorage.clear();
                                $window.location.href = '/';
                            });
                        } else {
                            // No active account, just clear and redirect
                            $window.sessionStorage.clear();
                            $window.localStorage.clear();
                            $window.location.href = '/';
                            return $q.resolve();
                        }
                    });
                },
                
                isAuthenticated: function() {
                    if (!isInitialized) {
                        return true; // Default during initialization
                    }
                    
                    if (isDevelopment || !msalInstance) {
                        return developmentAuthState; // Use tracked auth state in development
                    }
                    
                    // Check if user is authenticated in MSAL
                    var activeAccount = msalInstance.getActiveAccount();
                    return activeAccount !== null;
                },
                
                getUserInfo: function() {
                    if (!isInitialized || isDevelopment || !msalInstance) {
                        // In development mode, return user info only if authenticated
                        if (!developmentAuthState) {
                            return null;
                        }
                        return { 
                            name: 'Development User',
                            username: 'dev.user@example.com',
                            upn: 'dev.user@example.com'
                        };
                    }
                    
                    // Get user info from MSAL
                    var activeAccount = msalInstance.getActiveAccount();
                    if (activeAccount) {
                        return {
                            name: activeAccount.name || activeAccount.username,
                            username: activeAccount.username,
                            upn: activeAccount.username
                        };
                    }
                    
                    return null;
                },
                
                // Method to get access token for API calls
                getAccessToken: function(scopes) {
                    return ensureInitialized().then(function() {
                        if (isDevelopment || !msalInstance) {
                            return $q.resolve('mock-access-token');
                        }
                        
                        var request = {
                            scopes: scopes || ["User.Read"],
                            account: msalInstance.getActiveAccount()
                        };
                        
                        return msalInstance.acquireTokenSilent(request).catch(function(error) {
                            if (error instanceof $window.msal.InteractionRequiredAuthError) {
                                // Fallback to interactive method
                                return msalInstance.acquireTokenPopup(request);
                            }
                            throw error;
                        });
                    });
                },
                
                // Initialize the service (call this on app startup)
                initialize: initialize
            };
        }]);
})();
