(function() {
    'use strict';

    angular
        .module('app')
        .controller('GroupsController', GroupsController);

    GroupsController.$inject = ['$scope', '$http', '$location', '$log', 'GroupFactory', 'AssessmentFactory'];
    function GroupsController($scope, $http, $location, $log, GroupFactory, AssessmentFactory) {
        console.log('GroupsController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        // Initialize controller
        activate();

        ////////////////

        function activate() {
            console.log('GroupsController - Starting activation');
            fetchUiDefinition();
            loadGroups();
        }

        function fetchUiDefinition() {
            console.log('GroupsController - Fetching UI definition from API');
            $scope.loading = true;
            
            $http.get('/api/ui/groups')
                .then(function(response) {
                    console.log('GroupsController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('GroupsController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Fallback UI data
                    $scope.ui = {
                        title: 'Groups',
                        description: 'Select a group to view assessments and details',
                        subtitle: 'Assessment Groups',
                        loading: {
                            text: 'Loading group data...'
                        }
                    };
                });
        }

        $scope.navigate = function(name) {
            $location.path('/groups/' + name);
        };

        function loadGroups() {
            $scope.loadingGroups = true;
            $log.info('GroupsController - Loading groups');
            getData();
        }

        function getData() {
            GroupFactory.getData().then(function(results) {
                // store the results in the scope
                $scope.groups = results;
                // hide loading indicator
                $scope.loadingGroups = false;
            });
        }

        // Expose functions to scope if needed
        $scope.refreshContent = fetchUiDefinition;

    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = GroupsController;
    }

})();