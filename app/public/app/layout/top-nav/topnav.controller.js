(function () {
    'use strict';

    angular
        .module('app')
        .controller('TopNavController', TopNavController);

    TopNavController.$inject = ['$scope', 'msalAuthService'];

    function TopNavController($scope, msalAuthService) {
        /* jshint validthis:true */
        var vm = this;
        vm.title = 'topnav';

        activate();

        function activate() {
            //setup the navigation
            initNav();
            
            // Get user info - always set for testing/development
            $scope.userInfo = {
                profile: {
                    name: 'Development User' // Default for testing
                }
            };
            
            if (msalAuthService.isAuthenticated()) {
                var account = msalAuthService.getUserInfo();
                if (account) {
                    $scope.userInfo.profile = {
                        name: account.name || account.username || 'User'
                    };
                }
            }
            
            // Listen for login success
            $scope.$on('msal:loginSuccess', function(event, account) {
                if (account) {
                    $scope.userInfo.profile = {
                        name: account.name || account.username || 'User'
                    };
                    $scope.$apply();
                }
            });
        }

        function initNav() {
            // logout of the current user with the msal service
            $scope.logout = function () {
                msalAuthService.logout();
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
    }
})();
