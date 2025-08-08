(function () {
    'use strict';

    angular
        .module('app')
        .controller('LoginController', LoginController);

    LoginController.$inject = ['$scope', '$http', 'msalAuthService']; 

    function LoginController($scope, $http, msalAuthService) {
        /* jshint validthis:true */
        var vm = this;
        vm.title = 'login';

        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        activate();

        function activate() {
            fetchUiDefinition();
        }

        function fetchUiDefinition() {
            $scope.loading = true;
            
            $http.get('/api/ui/login')
                .then(function(response) {
                    console.log('LoginController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                })
                .catch(function(error) {
                    console.error('LoginController - UI API failed, using fallback:', error);
                    // Comprehensive fallback data for login page
                    $scope.ui = {
                        title: 'Sign In to COECheck',
                        description: 'Welcome to the Center of Excellence Assessment Tool',
                        subtitle: 'Microsoft 365 Center of Excellence',
                        instructions: 'Click the button below to sign in with your Microsoft 365 account.',
                        buttons: {
                            login: 'Sign In with Microsoft 365',
                            loginDescription: 'Use your organizational account to access the assessment tool'
                        },
                        features: {
                            title: 'What you can do with COECheck:',
                            items: [
                                'Assess your Azure practice maturity',
                                'Track improvement over time',
                                'Generate detailed reports',
                                'Collaborate with your team'
                            ]
                        },
                        footer: {
                            privacy: 'Privacy Policy',
                            terms: 'Terms of Service',
                            support: 'Support'
                        }
                    };
                    $scope.loading = false;
                    $scope.error = 'Unable to load dynamic content. Using default content.';
                });
        }
        
        $scope.login = function () {
            msalAuthService.login();
        };

        // Refresh function for dynamic content updates
        $scope.refreshContent = fetchUiDefinition;
    }
})();
