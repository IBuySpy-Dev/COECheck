(function() {
    'use strict';

    angular
        .module('app')
        .controller('GroupController', GroupController);

    GroupController.$inject = ['$scope', '$http', '$location', '$log', '$routeParams', 'GroupFactory', 'AssessmentFactory'];
    function GroupController($scope, $http, $location, $log, $routeParams, GroupFactory, AssessmentFactory) {
        console.log('GroupController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        activate();

        ////////////////

        function activate() {
            console.log('GroupController - Starting activation');
            fetchUiDefinition();
            
            $log.info('GroupController Activated');
            getData();
        }

        function fetchUiDefinition() {
            console.log('GroupController - Fetching UI definition from API');
            $scope.loading = true;
            
            $http.get('/api/ui/group')
                .then(function(response) {
                    console.log('GroupController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('GroupController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Fallback UI data
                    $scope.ui = {
                        title: 'Group Details',
                        description: 'View and manage assessments for this group',
                        actions: {
                            newAssessment: {
                                text: 'Create New Assessment',
                                icon: 'fa-plus'
                            }
                        },
                        table: {
                            title: 'Assessments',
                            headers: ['Assessment Date', 'Performed By', 'Score'],
                            emptyText: 'No assessments found for this group'
                        },
                        loading: {
                            text: 'Loading group data...'
                        }
                    };
                });
        }

        $scope.navigate = function(id) {
            $location.path('/assessments/' + id);
        };

        $scope.formatDate = function(date) {
            return moment(date).calendar();
        };

        $scope.firstDate = function() {
            if ($scope.assessments.length > 0) {
                return $scope.formatDate($scope.assessments.slice(-1)[0].created);
            }
        };

        $scope.lastDate = function() {
            if ($scope.assessments.length > 0) {
                return $scope.formatDate($scope.assessments[0].created);
            }
        };

        function getData() {
                
            // show loading indicator
            $scope.loadingAssessments = true;

            // get group's name
            $scope.groupName = $routeParams.name;
            
            // create an array for assessment data
            $scope.assessments = [];
            
            GroupFactory.getAssessments($scope.groupName).then(function(results) {

                // store the results in the scope
                $scope.assessments = results;

                // hide loading indicator
                $scope.loadingAssessments = false;

            });
        }

        // Expose functions to scope if needed
        $scope.refreshContent = fetchUiDefinition;

    }

})();