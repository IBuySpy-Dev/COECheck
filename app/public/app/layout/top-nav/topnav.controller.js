(function () {
    'use strict';

    // Development logging - only log module loading in development
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        console.debug('TopNav controller module loaded');
    }
    
    angular
        .module('app')
        .controller('TopNavController', TopNavController);

    // Include all services actually used below
    TopNavController.$inject = ['$scope', '$rootScope', '$http', '$window', 'rbacService', 'msalAuthService'];

    function TopNavController($scope, $rootScope, $http, $window, rbacService, msalAuthService) {
        /* jshint validthis:true */
        var vm = this;
        vm.title = 'topnav';

        // Development logging
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            console.debug('TopNavController initialized');
        }
        
        // TEST: Basic user info and functions for debugging
        $scope.userInfo = {
            profile: {
                name: 'Test User (Minimal)',
                upn: 'test@example.com'
            }
        };
        
        $scope.switchMockUser = function(userType) {
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                console.debug('Switching mock user to:', userType);
            }
            
            // Call the backend API to switch users
            fetch('/api/dev/switch-user', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userType: userType })
            })
            .then(function(response) {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(function(data) {
                if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                    console.debug('User switched successfully:', data);
                }
                // Reload user info after successful switch
                loadUserInfo();
                // Show success message
                alert('Switched to ' + userType + ' user successfully!');
            })
            .catch(function(error) {
                console.error('Error switching user:', error);
                alert('Failed to switch user: ' + error.message);
            });
        };

        function loadUserInfo() {
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                console.debug('Loading user info...');
            }
            
            fetch('/api/user')
                .then(function(response) {
                    if (!response.ok) {
                        throw new Error('Failed to fetch user info');
                    }
                    return response.json();
                })
                .then(function(userData) {
                    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                        console.debug('User info loaded:', userData);
                    }
                    $scope.$apply(function() {
                        $scope.userInfo = userData;
                        $scope.currentMockUser = userData.currentMockUser;
                    });
                })
                .catch(function(error) {
                    console.error('Error loading user info:', error);
                });
        }

    // TopNav controller initialized successfully

        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.rbac = {}; // Expose RBAC capabilities to the view
        
        // Development user switching
        $scope.isDevelopment = false;
        $scope.mockUsers = [];
        $scope.currentMockUser = null;

        activate();

        function activate() {
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                console.debug('TopNav Controller activate function starting');
            }
            fetchUiDefinition();
            // Setup the navigation actions
            initNav();
            
            // Check if we're in development mode and load mock users
            checkDevelopmentMode();
            
            // Load mock users for development
            loadMockUsers();
            // Load current user info
            loadUserInfo();

            // Initialize RBAC first, then set user info so navbar can render role
            rbacService.initialize().then(function() {

                // Set RBAC permissions for navigation
                $scope.rbac = {
                    canManageUsers: rbacService.canManageUsers(),
                    canDeleteAssessment: rbacService.canDeleteAssessment(),
                    canCreateAssessment: rbacService.canCreateAssessment(),
                    canEditAssessment: rbacService.canEditAssessment(),
                    canExportData: rbacService.canExportData(),
                    canViewAssessment: rbacService.canViewAssessment(),
                    userRoles: rbacService.getUserRoles(),
                    privilegeLevel: rbacService.getUserPrivilegeLevel()
                };

                if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                    console.debug('TopNav Controller: RBAC permissions set:', $scope.rbac);
                }

                // Initialize user info after RBAC so we can show role badge
                initUserInfo();
            }).catch(function(error) {
                console.error('TopNav Controller: RBAC initialization failed:', error);
                // Continue with basic user info even if RBAC fails
                initUserInfo();
            });
        }

        function initUserInfo() {
            $scope.userInfo = null;
            
            console.debug(' TopNav Controller: Initializing user info...');
            
            if (msalAuthService.isAuthenticated()) {
                console.debug(' TopNav Controller: User is authenticated, getting user info...');
                
                // Try to get detailed user info with roles first
                if (msalAuthService.getUserInfoDetailed) {
                    msalAuthService.getUserInfoDetailed().then(function(userInfo) {
                        console.debug(' TopNav Controller: Retrieved detailed user info:', userInfo);
                        
                        if (userInfo) {
                            $scope.userInfo = {
                                profile: {
                                    name: userInfo.displayName || userInfo.name || 'User',
                                    upn: userInfo.upn || userInfo.email || 'user@example.com',
                                    roles: userInfo.roles || []
                                }
                            };
                            console.debug(' TopNav Controller: Set detailed userInfo:', $scope.userInfo);
                        }
                    }).catch(function(error) {
                        console.warn('TopNav Controller: Failed to get detailed user info, falling back to basic:', error);
                        setBasicUserInfo();
                    });
                } else {
                    setBasicUserInfo();
                }
            } else {
                console.debug(' TopNav Controller: User is not authenticated');
            }
        }
        
        function setBasicUserInfo() {
            var account = msalAuthService.getUserInfo();
            console.debug(' TopNav Controller: Retrieved basic account from MSAL service:', account);
            
            if (account) {
                $scope.userInfo = {
                    profile: {
                        name: account.name || account.username || 'User',
                        upn: account.upn || account.username || 'user@example.com',
                        roles: account.roles || []
                    }
                };
                console.debug(' TopNav Controller: Set basic userInfo:', $scope.userInfo);
            } else {
                console.debug(' TopNav Controller: Account is null/undefined');
            }
        }
            
        // Listen for login success on root scope
        $rootScope.$on('msal:loginSuccess', function(event, account) {
            console.debug(' TopNav Controller: Login success event received:', account);
            if (account) {
                $scope.userInfo = {
                    profile: {
                        name: account.name || account.username || 'User',
                        upn: account.upn || account.username || 'user@example.com',
                        roles: account.roles || []
                    }
                };
                // Refresh RBAC after login to update role badge
                rbacService.initialize().then(function() {
                    $scope.rbac = {
                        canManageUsers: rbacService.canManageUsers(),
                        canDeleteAssessment: rbacService.canDeleteAssessment(),
                        canCreateAssessment: rbacService.canCreateAssessment(),
                        canEditAssessment: rbacService.canEditAssessment(),
                        canExportData: rbacService.canExportData(),
                        canViewAssessment: rbacService.canViewAssessment(),
                        userRoles: rbacService.getUserRoles(),
                        privilegeLevel: rbacService.getUserPrivilegeLevel()
                    };
                });
                console.debug(' TopNav Controller: Updated userInfo after login:', $scope.userInfo);
                $scope.$applyAsync();
            } else {
                console.debug(' TopNav Controller: Login success but account is null');
            }
        });
        
        // Listen for logout on root scope
        $rootScope.$on('msal:logout', function() {
            $scope.userInfo = null;
            if ($scope.rbac) {
                $scope.rbac.userRoles = [];
                $scope.rbac.privilegeLevel = null;
            }
            $scope.$applyAsync();
        });
        
        function fetchUiDefinition() {
            $scope.loading = true;
            
            $http.get('/api/ui/topnav')
                .then(function(response) {
                    console.log('TopNavController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                })
                .catch(function(error) {
                    console.error('TopNavController - UI API failed, using fallback:', error);
                    // Comprehensive fallback data for navigation
                    $scope.ui = {
                        brand: {
                            title: 'COECheck',
                            subtitle: 'Assessment Tool'
                        },
                        navigation: {
                            home: 'Home',
                            assessments: 'Assessments',
                            groups: 'Groups',
                            admin: 'Admin',
                            help: 'Help'
                        },
                        userMenu: {
                            profile: 'Profile',
                            settings: 'Settings',
                            logout: 'Sign Out'
                        },
                        tooltips: {
                            home: 'Go to dashboard',
                            newAssessment: 'Create a new assessment',
                            groups: 'Manage groups',
                            admin: 'Administration panel',
                            help: 'Help and documentation',
                            logout: 'Sign out of your account'
                        }
                    };
                    $scope.loading = false;
                    $scope.error = 'Unable to load navigation content. Using default content.';
                });
        }

    function initNav() {
            // logout of the current user with the msal service
            $scope.logout = function () {
                msalAuthService.logout().then(function() {
                    // Broadcast logout event so all scopes update
                    $rootScope.$broadcast('msal:logout');
                }).catch(function(error) {
                    console.error('Logout failed:', error);
                    // Still broadcast logout event to clear UI
                    $rootScope.$broadcast('msal:logout');
                });
            };

            // implement the Bootstrap UI Dropdown control
            $scope.status = {
                isopen: false
            };

            $scope.toggled = function (open) {
                console.log('Dropdown is now: ', open);
            };

            $scope.toggleDropdown = function ($event) {
                $event.preventDefault();
                $event.stopPropagation();
                $scope.status.isopen = !$scope.status.isopen;
            };
        }
        
        // Development mode functions
        function checkDevelopmentMode() {
            console.debug(' TopNav Controller: Checking development mode...');
            // Check if we're in development mode by calling environment API
            $http.get('/api/environment').then(function(response) {
                console.debug(' TopNav Controller: Environment response:', response.data);
                if (response.data && response.data.env === 'development') {
                    console.debug(' TopNav Controller: Development mode detected, setting isDevelopment = true');
                    $scope.isDevelopment = true;
                    loadMockUsers();
                } else {
                    console.debug(' TopNav Controller: Not in development mode, env =', response.data ? response.data.env : 'undefined');
                }
            }).catch(function(error) {
                console.debug(' TopNav Controller: Could not determine environment:', error);
            });
        }
        
        function loadMockUsers() {
            console.debug(' LOAD MOCK USERS FUNCTION STARTING');
            console.debug(' Current $scope.isDevelopment:', $scope.isDevelopment);
            console.debug(' About to make HTTP call to /api/dev/users');
            
            // Set development mode to true for debugging
            $scope.isDevelopment = true;
            console.debug(' Force set isDevelopment = true');
            
            $http.get('/api/dev/users').then(function(response) {
                console.debug(' TopNav Controller: Mock users response:', response.data);
                if (response.data) {
                    $scope.mockUsers = response.data.users;
                    $scope.currentMockUser = response.data.currentUser;
                    console.debug(' TopNav Controller: Loaded mock users:', $scope.mockUsers);
                    console.debug(' TopNav Controller: Current mock user:', $scope.currentMockUser);
                    console.debug(' TopNav Controller: mockUsers length:', $scope.mockUsers ? $scope.mockUsers.length : 'undefined');
                    
                    // Force manual assignment for debugging
                    if (!$scope.mockUsers || $scope.mockUsers.length === 0) {
                        console.debug(' TopNav Controller: Creating fallback mock users');
                        $scope.mockUsers = [
                            { key: 'admin', name: 'Admin User', roles: ['Assessment.Admin'], isCurrent: true },
                            { key: 'contributor', name: 'Contributor User', roles: ['Assessment.Contributor'], isCurrent: false },
                            { key: 'reader', name: 'Reader User', roles: ['Assessment.Reader'], isCurrent: false }
                        ];
                    }
                    
                    $scope.$applyAsync(); // Force UI update
                    
                    // Verify the scope variables after setting
                    setTimeout(function() {
                        console.debug(' TopNav Controller: POST-UPDATE - isDevelopment:', $scope.isDevelopment);
                        console.debug(' TopNav Controller: POST-UPDATE - mockUsers:', $scope.mockUsers);
                    }, 100);
                } else {
                    console.debug(' TopNav Controller: No mock users data received');
                }
            }).catch(function(error) {
                console.error('TopNav Controller: Failed to load mock users:', error);
                
                // Fallback mock users for debugging
                console.debug(' TopNav Controller: Setting fallback mock users due to API error');
                $scope.isDevelopment = true;
                $scope.mockUsers = [
                    { key: 'admin', name: 'Admin User (Fallback)', roles: ['Assessment.Admin'], isCurrent: true },
                    { key: 'contributor', name: 'Contributor User (Fallback)', roles: ['Assessment.Contributor'], isCurrent: false },
                    { key: 'reader', name: 'Reader User (Fallback)', roles: ['Assessment.Reader'], isCurrent: false }
                ];
                $scope.$applyAsync();
            });
        }
        
        $scope.switchMockUser = function(userType) {
            console.debug(' CLICK DETECTED! switchMockUser function called with:', userType);
            
            if (!$scope.isDevelopment) return;
            
            console.debug(' TopNav Controller: Switching to mock user:', userType);
            
            $http.post('/api/dev/switch-user', { userType: userType }).then(function(response) {
                if (response.data.success) {
                    $scope.currentMockUser = response.data.currentUser;
                    console.debug(' TopNav Controller: Successfully switched to:', userType);
                    
                    // Refresh RBAC state from server and then force a full page reload
                    rbacService.refresh().finally(function() {
                        try {
                            // Persist a small flag to show we intentionally refreshed after role change
                            $window.sessionStorage.setItem('coecheck_role_switched', 'true');
                        } catch (_) {}
                        // Hard reload to ensure all routes/controllers re-evaluate permissions
                        $window.location.reload(true);
                    });
                }
            }).catch(function(error) {
                console.error('Failed to switch mock user:', error);
            });
        };
        
        // Refresh function for dynamic content updates
        $scope.refreshContent = fetchUiDefinition;
    }
})();
