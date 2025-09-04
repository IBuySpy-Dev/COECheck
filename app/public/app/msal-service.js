// MSAL Service for Azure AD authentication with support for both development and production modes
(function () {
    'use strict';

    angular
        .module('app')
    .factory('msalAuthService', ['$window', '$http', '$q', function($window, $http, $q) {
            
            // Service state
            var isDevelopment = true; // Default to development (overridden in initialize when environment is detected)
            var msalInstance = null;
            var environmentConfig = null;
            var isInitialized = false;
            var initializationPromise = null; // Cache the initialization promise to prevent race conditions
            var developmentAuthState = true; // Track auth state in development mode
            var DEV_AUTH_KEY = 'coecheck_dev_auth_state';
            
            // Helper function to check if there's an active authenticated user
            function hasActiveUser() {
                try {
                    if (!$window.msal || !$window.msal.PublicClientApplication) {
                        return false;
                    }
                    // Try to create a temporary instance to check for active accounts
                    var tempConfig = {
                        auth: {
                            // Use environment-provided values when available; otherwise, skip check
                            clientId: (environmentConfig && environmentConfig.aad_client_id) || "00000000-0000-0000-0000-000000000000",
                            authority: 'https://login.microsoftonline.com/' + ((environmentConfig && environmentConfig.aad_tenant_id) || 'common')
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

            // Helper to retrieve the first active account when msalInstance is not available
            function getFallbackActiveAccount() {
                try {
                    if (!$window.msal || !$window.msal.PublicClientApplication) {
                        return null;
                    }
                    var tempConfig = {
                        auth: {
                            clientId: (environmentConfig && environmentConfig.aad_client_id) || "00000000-0000-0000-0000-000000000000",
                            authority: 'https://login.microsoftonline.com/' + ((environmentConfig && environmentConfig.aad_tenant_id) || 'common')
                        }
                    };
                    var tempInstance = new $window.msal.PublicClientApplication(tempConfig);
                    var accounts = tempInstance.getAllAccounts();
                    return (accounts && accounts.length > 0) ? accounts[0] : null;
                } catch (_) {
                    return null;
                }
            }
            
            // Initialize service by checking environment
            function initialize() {
                if (isInitialized) {
                    return $q.resolve();
                }
                
                // Return cached promise if initialization is already in progress
                if (initializationPromise) {
                    return initializationPromise;
                }
                
                console.log('🔐 MSAL Service: Starting initialization...');
                
                initializationPromise = $http.get('/api/environment').then(function(response) {
                    environmentConfig = response.data;
                    // Only use development mode when explicitly set to development
                    // In production, always use production mode to ensure proper MSAL initialization
                    var shouldUseDevelopmentMode = environmentConfig.env === 'development';
                    
                    isDevelopment = shouldUseDevelopmentMode;
                    
                    console.log('🔐 MSAL Service Environment Detection:', {
                        environment: environmentConfig.env,
                        isDevelopment: isDevelopment,
                        hasAADConfig: !!(environmentConfig.aad_client_id && environmentConfig.aad_tenant_id),
                        aad_client_id: environmentConfig.aad_client_id ? 'Present' : 'Missing',
                        aad_tenant_id: environmentConfig.aad_tenant_id ? 'Present' : 'Missing',
                        msalLibraryLoaded: typeof $window.msal !== 'undefined',
                        reason: shouldUseDevelopmentMode ? 'Development environment' : 'Production environment'
                    });
                    
                    // Initialize MSAL for production if we have proper config
                    if (!isDevelopment && environmentConfig.aad_client_id && environmentConfig.aad_tenant_id) {
                        console.log('🔐 MSAL Service: Initializing production MSAL...');
                        initializeMSAL();
                    } else if (!isDevelopment) {
                        console.error('🔐 MSAL Service: Production mode but missing AAD config!', {
                            aad_client_id: environmentConfig.aad_client_id,
                            aad_tenant_id: environmentConfig.aad_tenant_id
                        });
                    }
                    
                    // In development, restore persisted auth state so logout survives reloads
                    if (isDevelopment) {
                        try {
                            var stored = $window.sessionStorage.getItem(DEV_AUTH_KEY);
                            if (stored === 'false') {
                                developmentAuthState = false;
                            } else if (stored === 'true') {
                                developmentAuthState = true;
                            } else {
                                // default to authenticated on first run
                                developmentAuthState = true;
                                $window.sessionStorage.setItem(DEV_AUTH_KEY, 'true');
                            }
                            console.log('🔐 MSAL Service: Restored dev auth state:', developmentAuthState);
                        } catch (e) {
                            console.warn('🔐 MSAL Service: Could not restore dev auth state:', e.message);
                        }
                    }

                    isInitialized = true;
                    initializationPromise = null; // Clear the cached promise
                }).catch(function(error) {
                    console.warn('🔐 MSAL Service: Failed to get environment config, defaulting to development mode:', error);
                    isDevelopment = true;
                    // Attempt to restore stored dev auth state even if env call failed
                    try {
                        var stored = $window.sessionStorage.getItem(DEV_AUTH_KEY);
                        if (stored === 'false') developmentAuthState = false;
                        if (stored === 'true') developmentAuthState = true;
                    } catch (_) {}
                    isInitialized = true;
                    initializationPromise = null; // Clear the cached promise
                });
                
                return initializationPromise;
            }
            
            // Initialize MSAL instance for production
            function initializeMSAL() {
                console.log('🔐 MSAL Service: initializeMSAL called');
                
                if (typeof $window.msal === 'undefined') {
                    console.error('🔐 MSAL Service: MSAL library not loaded, falling back to development mode');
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
                
                console.log('🔐 MSAL Service: Creating MSAL instance with config:', {
                    clientId: msalConfig.auth.clientId,
                    authority: msalConfig.auth.authority,
                    redirectUri: msalConfig.auth.redirectUri
                });
                
                try {
                    msalInstance = new $window.msal.PublicClientApplication(msalConfig);
                    console.log('🔐 MSAL Service: MSAL initialized successfully for production');
                    
                    // Check for existing accounts
                    var accounts = msalInstance.getAllAccounts();
                    console.log('🔐 MSAL Service: Found ' + accounts.length + ' existing accounts');
                    if (accounts.length > 0) {
                        msalInstance.setActiveAccount(accounts[0]);
                        console.log('🔐 MSAL Service: Set active account:', accounts[0].username);
                    }
                } catch (error) {
                    console.error('🔐 MSAL Service: Failed to initialize MSAL:', error);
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
            var service = {
                login: function() {
                    return ensureInitialized().then(function() {
                        console.log('🔐 MSAL Service: Login called', {
                            isDevelopment: isDevelopment,
                            hasMsalInstance: !!msalInstance
                        });
                        
                        if (isDevelopment || !msalInstance) {
                            console.log('🔐 MSAL Service: Development mode login - setting auth state');
                            // In development, set logged in state
                            developmentAuthState = true;
                            try { $window.sessionStorage.setItem(DEV_AUTH_KEY, 'true'); } catch (_) {}
                            return $q.resolve({
                                name: 'Development User',
                                username: 'dev.user@example.com',
                                upn: 'dev.user@example.com'
                            });
                        }
                        
                        // Production MSAL login
                        console.log('🔐 MSAL Service: Initiating Azure AD login...');
                        var loginRequest = {
                            scopes: ["openid", "profile", "User.Read"],
                            prompt: "select_account"
                        };
                        
                        return msalInstance.loginPopup(loginRequest).then(function(response) {
                            console.log('🔐 MSAL Service: Azure AD login successful:', response);
                            return response.account;
                        }).catch(function(error) {
                            console.error('🔐 MSAL Service: Azure AD login failed:', error);
                            throw error;
                        });
                    });
                },
                
                logout: function() {
                    return ensureInitialized().then(function() {
                        if (isDevelopment || !msalInstance) {
                            console.log('Development mode logout - clearing auth state');
                            // In development, set logged out state and persist it across reloads
                            developmentAuthState = false;
                            try {
                                // Clear session and then persist our dev flag again
                                $window.sessionStorage.clear();
                                $window.sessionStorage.setItem(DEV_AUTH_KEY, 'false');
                            } catch (_) {}
                            try { $window.localStorage.clear(); } catch (_) {}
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
                    // During initialization, assume authenticated to avoid flashing
                    if (!isInitialized) {
                        return true;
                    }

                    // In development mode, reflect the current dev auth state so logout works
                    if (isDevelopment) {
                        return !!developmentAuthState;
                    }

                    // Production
                    if (msalInstance) {
                        var activeAccount = msalInstance.getActiveAccount();
                        return activeAccount !== null;
                    }

                    // Fallback: no instance yet, check using temporary instance if MSAL is present
                    return hasActiveUser();
                },
                
                getUserInfo: function() {
                    console.log('🔐 MSAL Service: getUserInfo called', {
                        isInitialized: isInitialized,
                        isDevelopment: isDevelopment,
                        hasMsalInstance: !!msalInstance
                    });
                    
                    if (!isInitialized || isDevelopment || !msalInstance) {
                        // In development mode, only return user info if logged in
                        if (isDevelopment) {
                            if (!developmentAuthState) {
                                console.log('🔐 MSAL Service: Dev mode logged out, returning null user');
                                return null;
                            }
                            console.log('🔐 MSAL Service: Returning development user info');
                            return { 
                                name: 'Development User',
                                username: 'dev.user@example.com',
                                upn: 'dev.user@example.com',
                                // Do not assign roles client-side in development; backend /api/user provides roles
                                roles: []
                            };
                        }

                        // Production but not initialized or no msalInstance
                        if (!msalInstance) {
                            var fallbackAccount = getFallbackActiveAccount();
                            if (fallbackAccount) {
                                var fallbackRoles = [];
                                if (fallbackAccount.idTokenClaims && fallbackAccount.idTokenClaims.roles) {
                                    fallbackRoles = fallbackAccount.idTokenClaims.roles;
                                }
                                return {
                                    name: fallbackAccount.name || fallbackAccount.username,
                                    username: fallbackAccount.username,
                                    upn: fallbackAccount.username,
                                    roles: fallbackRoles
                                };
                            }
                        }
                        // Not initialized and no available account
                        return null;
                    }
                    
                    // Get user info from MSAL
                    var activeAccount = msalInstance.getActiveAccount();
                    console.log('🔐 MSAL Service: Active account from MSAL:', activeAccount);
                    
                    if (activeAccount) {
                        // Extract roles from token claims if available
                        var roles = [];
                        if (activeAccount.idTokenClaims && activeAccount.idTokenClaims.roles) {
                            roles = activeAccount.idTokenClaims.roles;
                        }
                        
                        var userInfo = {
                            name: activeAccount.name || activeAccount.username,
                            username: activeAccount.username,
                            upn: activeAccount.username,
                            roles: roles
                        };
                        console.log('🔐 MSAL Service: Returning production user info:', userInfo);
                        return userInfo;
                    }
                    
                    console.log('🔐 MSAL Service: No active account found, returning null');
                    return null;
                },
                
                // Get detailed user info including roles from backend
                getUserInfoDetailed: function() {
                    console.log('🔐 MSAL Service: getUserInfoDetailed called');
                    
                    // Always try to get from backend first for most up-to-date role information
                    return $http.get('/api/user').then(function(response) {
                        console.log('🔐 MSAL Service: User info from backend:', response.data);
                        return response.data;
                    }).catch(function(error) {
                        console.warn('🔐 MSAL Service: Failed to get user info from backend, falling back to local:', error);
                        // Fallback to local user info
                        return service.getUserInfo();
                    });
                },
                
                // Method to get access token for API calls
                getAccessToken: function(scopes) {
                    // Fast-path in development to avoid blocking
                    if (isDevelopment) {
                        return $q.resolve('mock-access-token');
                    }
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
            
            return service;
        }]);
})();
