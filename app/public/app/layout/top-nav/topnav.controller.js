(function () {
    'use strict';

    angular
        .module('app')
        .controller('TopNavController', TopNavController);

    // Include all services actually used below
    TopNavController.$inject = ['$scope', '$rootScope', '$http', '$window', 'rbacService', 'msalAuthService'];

    function TopNavController($scope, $rootScope, $http, $window, rbacService, msalAuthService) {
        /* jshint validthis:true */
        var vm = this;
        vm.title = 'topnav';
        
        // TEST: Basic user info and functions for debugging
        $scope.userInfo = {
            profile: {
                name: 'Test User (Minimal)',
                upn: 'test@example.com'
            }
        };
        
        $scope.switchMockUser = function(userType) {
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
                // Reload user info after successful switch
                loadUserInfo();
                // Show success message
                alert('✅ Switched to ' + userType + ' user successfully!');
            })
            .catch(function(error) {
                console.error('Error switching user:', error);
                alert('❌ Failed to switch user: ' + error.message);
            });
        };

        function loadUserInfo() {
            fetch('/api/user')
                .then(function(response) {
                    if (!response.ok) {
                        throw new Error('Failed to fetch user info');
                    }
                    return response.json();
                })
                .then(function(userData) {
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
            
            if (msalAuthService.isAuthenticated()) {
                // Try to get detailed user info with roles first
                if (msalAuthService.getUserInfoDetailed) {
                    msalAuthService.getUserInfoDetailed().then(function(userInfo) {
                        if (userInfo) {
                            $scope.userInfo = {
                                profile: {
                                    name: userInfo.displayName || userInfo.name || 'User',
                                    upn: userInfo.upn || userInfo.email || 'user@example.com',
                                    roles: userInfo.roles || []
                                }
                            };
                        }
                    }).catch(function(error) {
                        console.warn('TopNav Controller: Failed to get detailed user info, falling back to basic:', error);
                        setBasicUserInfo();
                    });
                } else {
                    setBasicUserInfo();
                }
            }
        }
        
        function setBasicUserInfo() {
            var account = msalAuthService.getUserInfo();
            
            if (account) {
                $scope.userInfo = {
                    profile: {
                        name: account.name || account.username || 'User',
                        upn: account.upn || account.username || 'user@example.com',
                        roles: account.roles || []
                    }
                };
            }
        }
            
        // Listen for login success on root scope
        $rootScope.$on('msal:loginSuccess', function(event, account) {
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
                $scope.$applyAsync();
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
            // Check if we're in development mode by calling environment API
            $http.get('/api/environment').then(function(response) {
                if (response.data && response.data.env === 'development') {
                    $scope.isDevelopment = true;
                    loadMockUsers();
                }
            }).catch(function(error) {
                console.log('TopNav Controller: Could not determine environment:', error);
            });
        }
        
        function loadMockUsers() {
            // Set development mode to true for debugging
            $scope.isDevelopment = true;
            
            $http.get('/api/dev/users').then(function(response) {
                if (response.data) {
                    $scope.mockUsers = response.data.users;
                    $scope.currentMockUser = response.data.currentUser;
                    
                    // Force manual assignment for debugging
                    if (!$scope.mockUsers || $scope.mockUsers.length === 0) {
                        $scope.mockUsers = [
                            { key: 'admin', name: 'Admin User', roles: ['Assessment.Admin'], isCurrent: true },
                            { key: 'contributor', name: 'Contributor User', roles: ['Assessment.Contributor'], isCurrent: false },
                            { key: 'reader', name: 'Reader User', roles: ['Assessment.Reader'], isCurrent: false }
                        ];
                    }
                    
                    $scope.$applyAsync(); // Force UI update
                }
            }).catch(function(error) {
                console.error('TopNav Controller: Failed to load mock users:', error);
                
                // Fallback mock users for debugging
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
            if (!$scope.isDevelopment) return;
            
            $http.post('/api/dev/switch-user', { userType: userType }).then(function(response) {
                if (response.data.success) {
                    $scope.currentMockUser = response.data.currentUser;
                    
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
