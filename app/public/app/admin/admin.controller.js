(function() {
    'use strict';

    angular
        .module('app')
        .controller('AdminController', AdminController);

    AdminController.$inject = ['$scope', '$http', '$log', '$location', 'BootstrapModal', 'GroupFactory', 'AssessmentFactory', 'AssessmentTypeFactory'];
    function AdminController($scope, $http, $log, $location, BootstrapModal, GroupFactory, AssessmentFactory, AssessmentTypeFactory) {
        console.log('AdminController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.loadingGroups = true;
        $scope.loadingAssessments = true;
        $scope.loadingAssessmentTypes = true;

        // Initialize controller
        activate();

        ////////////////

        function activate() {
            console.log('AdminController - Starting activation');
            fetchUiDefinition();
            loadGroups();
            loadAssessments();
            loadAssessmentTypes();
        }

        function fetchUiDefinition() {
            console.log('AdminController - Fetching UI definition from API');
            $scope.loading = true;
            
            $http.get('/api/ui/admin')
                .then(function(response) {
                    console.log('AdminController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('AdminController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Fallback UI data
                    $scope.ui = {
                        title: 'Admin',
                        subtitle: 'Administration Panel',
                        description: 'Manage groups, assessments, and system settings',
                        groups: {
                            title: 'Groups',
                            addButton: {
                                text: 'Add a New Group',
                                icon: 'fa-plus'
                            },
                            table: {
                                headers: ['Name', 'Edit', 'Delete']
                            }
                        },
                        assessments: {
                            title: 'Assessments',
                            table: {
                                headers: ['Title', 'Author', 'Created', 'Group', 'Delete']
                            }
                        },
                        loading: {
                            groups: 'Loading groups...',
                            assessments: 'Loading assessments...'
                        }
                    };
                });
        }

        function loadGroups() {
            getGroups();
        }

        function loadAssessments() {
            getAssessments();
        }

        function getData() {
            getGroups();
            getAssessments();
        }

        function getGroups() {
            // get all Groups
            GroupFactory.getData().then(function(results) {
                // store data in scope
                $scope.groups = results;
                // hide loading indicator
                $scope.loadingGroups = false;
            });
        }

        function getAssessments() {
            AssessmentFactory.getAssessments().then(function(results) {
                console.log('Retrieved assessment data');
                // store the results in the scope
                $scope.assessments = results;
                // hide loading indicator
                $scope.loadingAssessments = false;
            });
        }

        function loadAssessmentTypes() {
            $scope.loadingAssessmentTypes = true;
            AssessmentTypeFactory.getData().then(function(results) {
                console.log('Retrieved assessment types data:', results);
                $scope.assessmentTypes = results;
                $scope.loadingAssessmentTypes = false;
            }).catch(function(error) {
                console.error('Error loading assessment types:', error);
                $scope.loadingAssessmentTypes = false;
            });
        }

        // Assessment Type Management Functions
        $scope.setDefaultAssessmentType = function(assessmentType) {
            AssessmentTypeFactory.setDefaultType(assessmentType.id).then(function() {
                console.log('Set default assessment type:', assessmentType.title);
                // Refresh the list
                loadAssessmentTypes();
            }).catch(function(error) {
                console.error('Error setting default assessment type:', error);
            });
        };

        $scope.toggleAssessmentTypeStatus = function(assessmentType) {
            const updatedType = {
                ...assessmentType,
                isActive: !assessmentType.isActive
            };
            
            AssessmentTypeFactory.updateAssessmentType(assessmentType.id, updatedType).then(function() {
                console.log('Toggled assessment type status:', assessmentType.title);
                // Refresh the list
                loadAssessmentTypes();
            }).catch(function(error) {
                console.error('Error toggling assessment type status:', error);
            });
        };

        // Existing functions preserved
        $scope.openGroupNewModal = function(e) {
                
            var modalInstance = BootstrapModal.open({
                templateUrl: '/app/layout/modal/group-new/group-new.modal.html',
                controller: 'GroupNewModalController',
                size: 'sm'
            });

            modalInstance.result.then(function(newGroup) {
                $scope.groups.push(newGroup);
            }, function() {
                $log.info('Modal dismissed at: ' + new Date());
            });

        };

        $scope.editGroup = function(group) {

            var modalInstance = BootstrapModal.open({
                templateUrl: '/app/layout/modal/group-edit/group-edit.modal.html',
                controller: 'GroupEditModalController',
                size: 'sm',
                resolve: {
                    group: function() {
                        return group;
                    }
                }
            });

            modalInstance.result.then(function(newGroup) {

            }, function() {
                $log.info('Modal dismissed at: ' + new Date());
            });

        };

        $scope.deleteGroup = function(deletedGroup) {

            // pop confirmation window
            if (confirm("Are you sure you would like to delete the group " + deletedGroup.title + "?") === true) {

                // delete a group
                GroupFactory.deleteGroup(deletedGroup.id).then(function(result) {

                    if (result === true) {
                        // group was succesfully deleted
                        // remove from scope array

                        // loop through the array of groups and splice out the newly deleted group
                        $scope.groups.forEach(function(group, index) {

                            if (group.id == deletedGroup.id) {

                                // remove deleted group from the scope array
                                $scope.groups.splice(index, 1);

                            }

                        });

                    }
                    else {
                        console.log('There was a problem deleting group ' + deletedGroup.id);
                    }

                });

            }

        };

        $scope.formatDate = function(date) {
            return moment(date).calendar();
        };
        
        $scope.navigateGroup = function (title) {
            $location.path('/groups/' + title);
        };
        
        $scope.navigateAssessment = function (id) {
            $location.path('/assessments/' + id);
        };

        // Expose functions to scope if needed
        $scope.refreshContent = fetchUiDefinition;

    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = AdminController;
    }

})();