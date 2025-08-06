(function () {
    'use strict';

    angular
        .module('app')
        .controller('LoginController', LoginController);

    LoginController.$inject = ['$scope', 'msalAuthService']; 

    function LoginController($scope, msalAuthService) {
        /* jshint validthis:true */
        var vm = this;
        vm.title = 'login';

        activate();

        function activate() {
        
            $scope.login = function () {
                msalAuthService.login();
            };
        
        }
    }
})();
