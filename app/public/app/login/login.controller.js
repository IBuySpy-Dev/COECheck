(function () {
    'use strict';

    angular
        .module('app')
        .controller('LoginController', LoginController);

    LoginController.$inject = ['$scope', '$http', '$window', 'msalAuthService']; 

    function LoginController($scope, $http, $window, msalAuthService) {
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
            
            // Load multiple UI definition files including all common ones
            Promise.all([
                fetch("/api/ui/messages-common").then(response => response.json()),
                fetch("/api/ui/branding-common").then(response => response.json()),
                fetch("/api/ui/table-common").then(response => response.json()),
                fetch("/api/ui/page-header-common").then(response => response.json()),
                fetch("/api/ui/assessment-types-ui").then(response => response.json()),
                $http.get('/api/ui/login')
            ])
                .then(function(responses) {
                    console.log('LoginController - UI API responses received');
                    // Responses: [messages, branding, table, pageHeader, assessmentTypes, login]
                    $scope.ui = responses[5].data; // login specific data
                    $scope.ui.messages = responses[0];
                    $scope.ui.branding = responses[1];
                    $scope.ui.table = responses[2];
                    $scope.ui.pageHeader = responses[3];
                    $scope.ui.assessmentTypes = responses[4];
                    $scope.loading = false;
                    $scope.$apply(); // Ensure Angular digest cycle runs
                })
                .catch(function(error) {
                    console.error('LoginController - UI API failed, using fallback:', error);
                    // Comprehensive fallback data including all common files structure
                    $scope.ui = {
                        title: 'Sign In to Milepost',
                        description: 'Welcome to the Center of Excellence Assessment Tool',
                        subtitle: 'Microsoft 365 Center of Excellence',
                        instructions: 'Click the button below to sign in with your Microsoft 365 account.',
                        messages: {
                            alerts: {
                                errors: {
                                    load_failed: 'Failed to load data. Please refresh the page.'
                                }
                            },
                            loading: {
                                default: 'Loading...'
                            }
                        },
                        branding: {
                            appName: 'Milepost',
                            tagline: 'Azure Center of Excellence Assessment Tool',
                            companyName: 'Microsoft'
                        },
                        table: {
                            headers: { name: 'Name', actions: 'Actions' },
                            emptyState: 'No data available'
                        },
                        pageHeader: {
                            defaultTitle: 'Sign In',
                            navigation: { home: 'Home', dashboard: 'Dashboard' }
                        },
                        assessmentTypes: {
                            default: 'General Assessment'
                        },
                        buttons: {
                            login: 'Sign In with Microsoft 365',
                            loginDescription: 'Use your organizational account to access the assessment tool'
                        },
                        features: {
                            title: 'What you can do with Milepost:',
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
                    $scope.$apply(); // Ensure Angular digest cycle runs
                });
        }
        
        $scope.login = function () {
            $scope.loading = true;
            msalAuthService.login().then(function(account) {
                console.log('Login successful:', account);
                // Emit login success event
                $scope.$emit('msal:loginSuccess', account);
                // Navigate to home page after successful login
                $window.location.href = '/#/';
            }).catch(function(error) {
                console.error('Login failed:', error);
                $scope.error = 'Login failed. Please try again.';
            }).finally(function() {
                $scope.loading = false;
            });
        };

        // Refresh function for dynamic content updates
        $scope.refreshContent = fetchUiDefinition;
    }
})();
