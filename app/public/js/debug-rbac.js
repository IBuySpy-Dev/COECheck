// MSAL Configuration (match your main app)
const msalConfig = {
    auth: {
        clientId: process.env.AAD_CLIENT_ID,
        authority: `https://login.microsoftonline.com/${process.env.AAD_TENANT_ID}`,
        redirectUri: window.location.origin
    },
    cache: {
        cacheLocation: 'localStorage',
        storeAuthStateInCookie: false
    }
};

const msalInstance = new msal.PublicClientApplication(msalConfig);

// Angular App
angular.module('debugApp', [])
.controller('DebugController', ['$scope', '$http', '$interval', function($scope, $http, $interval) {
    $scope.msalStatus = {
        isAuthenticated: false,
        user: null,
        roles: [],
        privilegeLevel: 'none'
    };

    $scope.backendStatus = {
        isAuthenticated: false,
        user: null,
        roles: [],
        privilegeLevel: 'none'
    };

    $scope.roleTests = {
        client: [],
        server: []
    };

    $scope.rawData = {
        msal: null,
        backend: null,
        debugApi: null
    };

    $scope.debugOutput = '';

    function log(message, level = 'info') {
        const timestamp = new Date().toLocaleTimeString();
        const prefix = `[${timestamp}] ${level.toUpperCase()}: `;
        $scope.debugOutput += prefix + message + '\n';
        console.log(prefix + message);

        // Auto-scroll to bottom
        setTimeout(() => {
            const debugOutput = document.getElementById('debugOutput');
            if (debugOutput) {
                debugOutput.scrollTop = debugOutput.scrollHeight;
            }
        }, 10);
    }

    function updateMsalStatus() {
        try {
            console.log('🔐 Debug Console: Updating MSAL status...');
            const accounts = msalInstance.getAllAccounts();
            console.log('🔐 Debug Console: Found accounts:', accounts.length);

            if (accounts.length > 0) {
                const account = accounts[0];
                console.log('🔐 Debug Console: Active account:', account);

                $scope.msalStatus.isAuthenticated = true;
                $scope.msalStatus.user = {
                    name: account.name || 'Unknown',
                    upn: account.username || 'Unknown'
                };

                // Extract roles from ID token claims
                if (account.idTokenClaims && account.idTokenClaims.roles) {
                    $scope.msalStatus.roles = account.idTokenClaims.roles;
                    console.log('🔐 Debug Console: Roles from idTokenClaims.roles:', account.idTokenClaims.roles);    
                } else if (account.roles) {
                    $scope.msalStatus.roles = account.roles;
                    console.log('🔐 Debug Console: Roles from account.roles:', account.roles);
                } else {
                    $scope.msalStatus.roles = [];
                    console.log('🔐 Debug Console: No roles found in account');
                }

                // Calculate privilege level
                if ($scope.msalStatus.roles.includes('Assessment.Admin')) {
                    $scope.msalStatus.privilegeLevel = 'admin';
                } else if ($scope.msalStatus.roles.includes('Assessment.Contributor')) {
                    $scope.msalStatus.privilegeLevel = 'contributor';
                } else if ($scope.msalStatus.roles.includes('Assessment.Reader')) {
                    $scope.msalStatus.privilegeLevel = 'reader';
                } else {
                    $scope.msalStatus.privilegeLevel = 'none';
                }

                $scope.rawData.msal = account;
                log(`MSAL Status Updated: ${account.name} (${$scope.msalStatus.privilegeLevel})`, 'info');

                // Force Angular to update the view safely
                $scope.$applyAsync();
            } else {
                $scope.msalStatus.isAuthenticated = false;
                $scope.msalStatus.user = null;
                $scope.msalStatus.roles = [];
                $scope.msalStatus.privilegeLevel = 'none';
                log('MSAL: No authenticated accounts found', 'warn');

                // Check if we need to redirect for login
                log('MSAL: Checking if redirect is needed...', 'info');

                // Force Angular to update the view safely
                $scope.$applyAsync();
            }
        } catch (error) {
            log(`MSAL Error: ${error.message}`, 'error');
            console.error('🔐 Debug Console: MSAL Error:', error);

            // Force Angular to update the view safely
            $scope.$applyAsync();
        }
    }

    function updateBackendStatus() {
        // First, let's try to get an access token for API calls
        const accounts = msalInstance.getAllAccounts();
        if (accounts.length > 0) {
            const account = accounts[0];

            // Try to get a token silently - using environment config for client ID
            const silentRequest = {
                scopes: ['api://' + (window.environmentConfig?.aad_client_id || 'REDACTED-CLIENT-ID') + '/access_as_user'],
                account: account
            };

            msalInstance.acquireTokenSilent(silentRequest)
                .then(function(response) {
                    console.log('🔐 Debug Console: Got access token for API call');
                    // Now call the backend with the token
                    $http.get('/api/user', {
                        headers: {
                            'Authorization': 'Bearer ' + response.accessToken
                        }
                    }).then(function(response) {
                        const userData = response.data;
                        $scope.backendStatus.isAuthenticated = true;
                        $scope.backendStatus.user = {
                            name: userData.displayName || userData.name,
                            upn: userData.userPrincipalName || userData.upn
                        };
                        $scope.backendStatus.roles = userData.roles || [];

                        // Calculate privilege level
                        if ($scope.backendStatus.roles.includes('Assessment.Admin')) {
                            $scope.backendStatus.privilegeLevel = 'admin';
                        } else if ($scope.backendStatus.roles.includes('Assessment.Contributor')) {
                            $scope.backendStatus.privilegeLevel = 'contributor';
                        } else if ($scope.backendStatus.roles.includes('Assessment.Reader')) {
                            $scope.backendStatus.privilegeLevel = 'reader';
                        } else {
                            $scope.backendStatus.privilegeLevel = 'none';
                        }

                        $scope.rawData.backend = userData;
                        log(`Backend Status Updated: ${$scope.backendStatus.user.name} (${$scope.backendStatus.privilegeLevel})`, 'info');
                        $scope.$applyAsync();
                    }).catch(function(error) {
                        $scope.backendStatus.isAuthenticated = false;
                        log(`Backend Error: ${error.status} - ${error.statusText}`, 'error');
                        $scope.$applyAsync();
                    });
                })
                .catch(function(error) {
                    console.log('🔐 Debug Console: Could not get access token silently, trying without token');       
                    // Try without token (will likely fail but gives us debug info)
                    $http.get('/api/user')
                        .then(function(response) {
                            const userData = response.data;
                            $scope.backendStatus.isAuthenticated = true;
                            $scope.backendStatus.user = {
                                name: userData.displayName || userData.name,
                                upn: userData.userPrincipalName || userData.upn
                            };
                            $scope.backendStatus.roles = userData.roles || [];

                            // Calculate privilege level
                            if ($scope.backendStatus.roles.includes('Assessment.Admin')) {
                                $scope.backendStatus.privilegeLevel = 'admin';
                            } else if ($scope.backendStatus.roles.includes('Assessment.Contributor')) {
                                $scope.backendStatus.privilegeLevel = 'contributor';
                            } else if ($scope.backendStatus.roles.includes('Assessment.Reader')) {
                                $scope.backendStatus.privilegeLevel = 'reader';
                            } else {
                                $scope.backendStatus.privilegeLevel = 'none';
                            }

                            $scope.rawData.backend = userData;
                            log(`Backend Status Updated: ${$scope.backendStatus.user.name} (${$scope.backendStatus.privilegeLevel})`, 'info');
                            $scope.$applyAsync();
                        })
                        .catch(function(error) {
                            $scope.backendStatus.isAuthenticated = false;
                            log(`Backend Error: ${error.status} - ${error.statusText}`, 'error');
                            $scope.$applyAsync();
                        });
                });
        } else {
            // No MSAL accounts, try API call without auth
            $http.get('/api/user')
                .then(function(response) {
                    const userData = response.data;
                    $scope.backendStatus.isAuthenticated = true;
                    $scope.backendStatus.user = {
                        name: userData.displayName || userData.name,
                        upn: userData.userPrincipalName || userData.upn
                    };
                    $scope.backendStatus.roles = userData.roles || [];

                    // Calculate privilege level
                    if ($scope.backendStatus.roles.includes('Assessment.Admin')) {
                        $scope.backendStatus.privilegeLevel = 'admin';
                    } else if ($scope.backendStatus.roles.includes('Assessment.Contributor')) {
                        $scope.backendStatus.privilegeLevel = 'contributor';
                    } else if ($scope.backendStatus.roles.includes('Assessment.Reader')) {
                        $scope.backendStatus.privilegeLevel = 'reader';
                    } else {
                        $scope.backendStatus.privilegeLevel = 'none';
                    }

                    $scope.rawData.backend = userData;
                    log(`Backend Status Updated: ${$scope.backendStatus.user.name} (${$scope.backendStatus.privilegeLevel})`, 'info');
                })
                .catch(function(error) {
                    $scope.backendStatus.isAuthenticated = false;
                    log(`Backend Error: ${error.status} - ${error.statusText}`, 'error');
                });
        }
    }

    function updateDebugApi() {
        // Reset debug API data first
        $scope.rawData.debugApi = {
            auth: null,
            rbac: null,
            token: null
        };
        
        // Update role tests for server-side to show pending
        $scope.roleTests.server = [
            { name: 'API Authentication', result: 'pending' },
            { name: 'Role Extraction', result: 'pending' },
            { name: 'Permission Validation', result: 'pending' }
        ];
        
        $scope.$applyAsync();
        
        // Check if we have MSAL accounts and try to get access token for debug API calls
        const accounts = msalInstance.getAllAccounts();
        
        function makeDebugApiCalls(headers = {}) {
            Promise.all([
                $http.get('/api/debug/auth', { headers: headers }).catch(function(error) {
                    log(`Debug auth API error: ${error.status} - ${error.statusText}`, 'error');
                    return { data: { error: error.statusText } };
                }),
                $http.get('/api/debug/rbac', { headers: headers }).catch(function(error) {
                    log(`Debug RBAC API error: ${error.status} - ${error.statusText}`, 'error');
                    return { data: { error: error.statusText } };
                }),
                $http.get('/api/debug/token', { headers: headers }).catch(function(error) {
                    log(`Debug token API error: ${error.status} - ${error.statusText}`, 'error');
                    return { data: { error: error.statusText } };
                })
            ]).then(function(responses) {
                $scope.rawData.debugApi = {
                    auth: responses[0].data,
                    rbac: responses[1].data,
                    token: responses[2].data
                };
                
                // Update server-side role tests based on debug API responses
                const authData = responses[0].data;
                const rbacData = responses[1].data;
                const tokenData = responses[2].data;
                
                $scope.roleTests.server = [
                    { 
                        name: 'API Authentication', 
                        result: authData.authentication && authData.authentication.isAuthenticated ? 'pass' : 'fail' 
                    },
                    { 
                        name: 'Role Extraction', 
                        result: authData.roles && authData.roles.length > 0 ? 'pass' : 'fail' 
                    },
                    { 
                        name: 'Permission Validation', 
                        result: rbacData.roleChecks && rbacData.roleChecks.detectedPrivilegeLevel !== 'none' ? 'pass' : 'fail' 
                    }
                ];
                
                log('Debug API data updated', 'info');
                $scope.$applyAsync();
            }).catch(function(error) {
                log(`Debug API Error: ${error.message}`, 'error');
                $scope.roleTests.server = [
                    { name: 'API Authentication', result: 'fail' },
                    { name: 'Role Extraction', result: 'fail' },
                    { name: 'Permission Validation', result: 'fail' }
                ];
                $scope.$applyAsync();
            });
        }
        
        // Try to get MSAL access token first, then make debug API calls
        if (accounts.length > 0) {
            const account = accounts[0];
            const silentRequest = {
                scopes: ['api://REDACTED-CLIENT-ID/access_as_user'],
                account: account
            };

            msalInstance.acquireTokenSilent(silentRequest)
                .then(function(response) {
                    console.log('🔐 Debug Console: Got access token for debug API calls');
                    // Make debug API calls with Bearer token
                    makeDebugApiCalls({
                        'Authorization': 'Bearer ' + response.accessToken
                    });
                })
                .catch(function(error) {
                    console.log('🔐 Debug Console: Could not acquire token silently, trying without auth:', error);
                    // Fall back to calls without auth (for development mode)
                    makeDebugApiCalls();
                });
        } else {
            // No MSAL accounts, make calls without auth (for development mode)
            makeDebugApiCalls();
        }
    }

    $scope.refreshAll = function() {
        log('Refreshing all data...', 'info');
        
        // Reset all data to initial state
        $scope.msalStatus = {
            isAuthenticated: false,
            user: null,
            roles: [],
            privilegeLevel: 'none'
        };

        $scope.backendStatus = {
            isAuthenticated: false,
            user: null,
            roles: [],
            privilegeLevel: 'none'
        };

        $scope.roleTests = {
            client: [],
            server: []
        };

        $scope.rawData = {
            msal: null,
            backend: null,
            debugApi: null
        };
        
        // Force Angular to update the view immediately with cleared data
        $scope.$applyAsync();
        
        // Wait a moment then fetch fresh data
        setTimeout(function() {
            updateMsalStatus();
            updateBackendStatus();
            updateDebugApi();
        }, 100);
    };

    $scope.testPermissions = function() {
        log('Testing permissions...', 'info');

        // Client-side tests (you'll need to inject RBAC service)
        $scope.roleTests.client = [
            { name: 'Can Create Assessment', result: $scope.msalStatus.privilegeLevel !== 'none' && $scope.msalStatus.privilegeLevel !== 'reader' },
            { name: 'Can Delete Assessment', result: $scope.msalStatus.privilegeLevel === 'admin' },
            { name: 'Can Manage Users', result: $scope.msalStatus.privilegeLevel === 'admin' },
            { name: 'Can Export Data', result: $scope.msalStatus.privilegeLevel !== 'none' && $scope.msalStatus.privilegeLevel !== 'reader' }
        ];

        // Server-side tests
        $scope.roleTests.server = [
            { name: 'API Authentication', result: 'pending' },
            { name: 'Role Extraction', result: 'pending' },
            { name: 'Permission Validation', result: 'pending' }
        ];

        log('Permission tests completed', 'info');
    };

    $scope.clearConsole = function() {
        $scope.debugOutput = '';
        log('Console cleared', 'info');
    };

    $scope.exportDebugData = function() {
        const debugData = {
            timestamp: new Date().toISOString(),
            msalStatus: $scope.msalStatus,
            backendStatus: $scope.backendStatus,
            rawData: $scope.rawData,
            debugOutput: $scope.debugOutput
        };

        const blob = new Blob([JSON.stringify(debugData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rbac-debug-${new Date().toISOString().slice(0, 19)}.json`;
        a.click();
        URL.revokeObjectURL(url);

        log('Debug data exported', 'info');
    };

    // Login function to ensure backend API scope consent
    $scope.loginWithBackendScope = function() {
        log('Initiating login with backend API scope...', 'info');
        
        const loginRequest = {
            scopes: [
                'openid',
                'profile',
                'User.Read',
                'api://REDACTED-CLIENT-ID/access_as_user'
            ],
            prompt: 'select_account'
        };

        msalInstance.loginPopup(loginRequest)
            .then(function(response) {
                log(`Login successful: ${response.account.username}`, 'success');
                msalInstance.setActiveAccount(response.account);
                // Refresh data after successful login
                setTimeout(function() {
                    $scope.refreshAll();
                }, 1000);
            })
            .catch(function(error) {
                log(`Login failed: ${error.message}`, 'error');
                console.error('🔐 Debug Console: Login error:', error);
            });
    };

    // Logout function
    $scope.logout = function() {
        log('Initiating logout...', 'info');
        
        const account = msalInstance.getActiveAccount();
        if (account) {
            const logoutRequest = {
                account: account,
                postLogoutRedirectUri: window.location.href
            };
            
            msalInstance.logoutPopup(logoutRequest)
                .then(function() {
                    log('Logout successful', 'success');
                    $scope.refreshAll();
                })
                .catch(function(error) {
                    log(`Logout failed: ${error.message}`, 'error');
                });
        } else {
            log('No active account to logout', 'warn');
        }
    };

    // Initialize
    log('RBAC Debug Console initialized', 'info');
    $scope.refreshAll();

    // Auto-refresh every 2 minutes (less aggressive)
    $interval(function() {
        $scope.refreshAll();
    }, 120000);
}]);

// Manual bootstrap after MSAL is ready
angular.element(document).ready(function() {
    console.log('🔐 Debug Console: Document ready, initializing MSAL');

    // Initialize MSAL first
    msalInstance.initialize().then(function() {
        console.log('🔐 Debug Console: MSAL initialized successfully');

        // Bootstrap Angular manually after MSAL is ready
        try {
            angular.bootstrap(document, ['debugApp'], {
                strictDi: false
            });
            console.log('🔐 Debug Console: Angular bootstrapped successfully');

            // Trigger a refresh after Angular is ready
            setTimeout(function() {
                const scope = angular.element(document.body).scope();
                if (scope && scope.refreshAll) {
                    console.log('🔐 Debug Console: Triggering refresh after bootstrap');
                    scope.refreshAll();
                }
            }, 500);

        } catch (error) {
            console.error('🔐 Debug Console: Angular bootstrap failed:', error);
        }

    }).catch(function(error) {
        console.error('🔐 Debug Console: MSAL initialization failed:', error);
        // Bootstrap Angular anyway for error display
        try {
            angular.bootstrap(document, ['debugApp'], {
                strictDi: false
            });
        } catch (bootstrapError) {
            console.error('🔐 Debug Console: Fallback bootstrap failed:', bootstrapError);
        }
    });
});
