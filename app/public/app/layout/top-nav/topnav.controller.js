(function () {
    'use strict';

    angular
        .module('app')
        .controller('TopNavController', TopNavController);

    TopNavController.$inject = ['$scope', '$rootScope', '$http', 'msalAuthService', 'rbacService'];

    function TopNavController($scope, $rootScope, $http, msalAuthService, rbacService) {
        /* jshint validthis:true */
        var vm = this;
        vm.title = 'topnav';

        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.rbac = {}; // Expose RBAC capabilities to the view

        activate();

        function activate() {
            fetchUiDefinition();
            // Setup the navigation actions
            initNav();

            // Initialize RBAC first, then set user info so navbar can render role
            console.log('🔐 TopNav Controller: Initializing RBAC...');
            rbacService.initialize().then(function() {
                console.log('🔐 TopNav Controller: RBAC initialized successfully');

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

                console.log('🔐 TopNav Controller: RBAC permissions set:', $scope.rbac);

                // Initialize user info after RBAC so we can show role badge
                initUserInfo();
            }).catch(function(error) {
                console.error('🔐 TopNav Controller: RBAC initialization failed:', error);
                // Continue with basic user info even if RBAC fails
                initUserInfo();
            });
        }

        function initUserInfo() {
            $scope.userInfo = null;
            
            console.log('🔐 TopNav Controller: Initializing user info...');
            
            if (msalAuthService.isAuthenticated()) {
                console.log('🔐 TopNav Controller: User is authenticated, getting user info...');
                
                // Try to get detailed user info with roles first
                if (msalAuthService.getUserInfoDetailed) {
                    msalAuthService.getUserInfoDetailed().then(function(userInfo) {
                        console.log('🔐 TopNav Controller: Retrieved detailed user info:', userInfo);
                        
                        if (userInfo) {
                            $scope.userInfo = {
                                profile: {
                                    name: userInfo.displayName || userInfo.name || 'User',
                                    upn: userInfo.upn || userInfo.email || 'user@example.com',
                                    roles: userInfo.roles || []
                                }
                            };
                            console.log('🔐 TopNav Controller: Set detailed userInfo:', $scope.userInfo);
                        }
                    }).catch(function(error) {
                        console.warn('🔐 TopNav Controller: Failed to get detailed user info, falling back to basic:', error);
                        setBasicUserInfo();
                    });
                } else {
                    setBasicUserInfo();
                }
            } else {
                console.log('🔐 TopNav Controller: User is not authenticated');
            }
        }
        
        function setBasicUserInfo() {
            var account = msalAuthService.getUserInfo();
            console.log('🔐 TopNav Controller: Retrieved basic account from MSAL service:', account);
            
            if (account) {
                $scope.userInfo = {
                    profile: {
                        name: account.name || account.username || 'User',
                        upn: account.upn || account.username || 'user@example.com',
                        roles: account.roles || []
                    }
                };
                console.log('🔐 TopNav Controller: Set basic userInfo:', $scope.userInfo);
            } else {
                console.log('🔐 TopNav Controller: Account is null/undefined');
            }
        }
            
        // Listen for login success on root scope
        $rootScope.$on('msal:loginSuccess', function(event, account) {
            console.log('🔐 TopNav Controller: Login success event received:', account);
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
                console.log('🔐 TopNav Controller: Updated userInfo after login:', $scope.userInfo);
                $scope.$applyAsync();
            } else {
                console.log('🔐 TopNav Controller: Login success but account is null');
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
        
        // Refresh function for dynamic content updates
        $scope.refreshContent = fetchUiDefinition;
    }
})();
