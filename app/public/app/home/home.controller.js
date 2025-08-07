(function() {
    'use strict';

    angular
        .module('app')
        .controller('HomeController', HomeController);

    HomeController.$inject = ['$scope', '$http', '$rootScope', 'AssessmentFactory'];

    function HomeController($scope, $http, $rootScope, AssessmentFactory) {
        console.log('HomeController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        // Initialize controller
        activate();

        function activate() {
            console.log('HomeController - Starting activation');
            fetchUiDefinition();
        }

        function fetchUiDefinition() {
            console.log('HomeController - Fetching UI definition from API');
            $scope.loading = true;
            
            $http.get('/api/ui/home')
                .then(function(response) {
                    console.log('HomeController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('HomeController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Fallback UI data
                    $scope.ui = {
                        title: 'Center of Excellence Assessment',
                        description: 'Welcome to the Power Platform Center of Excellence Assessment Tool',
                        subtitle: 'Evaluate your organization\'s Power Platform maturity',
                        features: [
                            {
                                title: 'Comprehensive Assessment',
                                description: 'Detailed evaluation across all key areas'
                            },
                            {
                                title: 'Actionable Insights',
                                description: 'Get specific recommendations for improvement'
                            },
                            {
                                title: 'Progress Tracking',
                                description: 'Monitor your organization\'s advancement over time'
                            }
                        ]
                    };
                });
        }

        // Expose functions to scope if needed
        $scope.refreshContent = fetchUiDefinition;
    }
})();
