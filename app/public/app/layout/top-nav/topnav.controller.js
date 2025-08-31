(function () {
    'use strict';

    angular
        .module('app')
        .controller('TopNavController', TopNavController);

    TopNavController.$inject = ['$scope', '$http', 'msalAuthService'];

    function TopNavController($scope, $http, msalAuthService) {
        /* jshint validthis:true */
        var vm = this;
        vm.title = 'topnav';

        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        activate();

        function activate() {
            fetchUiDefinition();
            //setup the navigation
            initNav();
            
            // Initialize user info based on authentication state
            $scope.userInfo = null;
            
            console.log('🔐 TopNav Controller: Initializing user info...');
            
            if (msalAuthService.isAuthenticated()) {
                console.log('🔐 TopNav Controller: User is authenticated, getting user info...');
                var account = msalAuthService.getUserInfo();
                console.log('🔐 TopNav Controller: Retrieved account from MSAL service:', account);
                
                if (account) {
                    $scope.userInfo = {
                        profile: {
                            name: account.name || account.username || 'User',
                            upn: account.upn || account.username || 'user@example.com'
                        }
                    };
                    console.log('🔐 TopNav Controller: Set userInfo:', $scope.userInfo);
                } else {
                    console.log('🔐 TopNav Controller: Account is null/undefined');
                }
            } else {
                console.log('🔐 TopNav Controller: User is not authenticated');
            }
            
            // Listen for login success
            $scope.$on('msal:loginSuccess', function(event, account) {
                console.log('🔐 TopNav Controller: Login success event received:', account);
                if (account) {
                    $scope.userInfo = {
                        profile: {
                            name: account.name || account.username || 'User',
                            upn: account.upn || account.username || 'user@example.com'
                        }
                    };
                    console.log('🔐 TopNav Controller: Updated userInfo after login:', $scope.userInfo);
                    $scope.$apply();
                } else {
                    console.log('🔐 TopNav Controller: Login success but account is null');
                }
            });
            
            // Listen for logout
            $scope.$on('msal:logout', function() {
                $scope.userInfo = null;
                $scope.$apply();
            });
        }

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
                    // Emit logout event to update UI
                    $scope.$emit('msal:logout');
                }).catch(function(error) {
                    console.error('Logout failed:', error);
                    // Still emit logout event to clear UI
                    $scope.$emit('msal:logout');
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
