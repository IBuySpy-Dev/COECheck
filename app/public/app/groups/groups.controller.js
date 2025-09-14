(function() {
    'use strict';

    angular
        .module('app')
        .controller('GroupsController', GroupsController);

    GroupsController.$inject = ['$scope', '$http', '$log', '$location', 'GroupFactory'];
    
    function GroupsController($scope, $http, $log, $location, GroupFactory) {
        console.log('GroupsController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.groups = [];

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
            
            // Load multiple UI definition files including all common ones
            Promise.all([
                fetch("/api/ui/messages-common").then(response => response.json()),
                fetch("/api/ui/branding-common").then(response => response.json()),
                fetch("/api/ui/table-common").then(response => response.json()),
                fetch("/api/ui/page-header-common").then(response => response.json()),
                fetch("/api/ui/assessment-types-ui").then(response => response.json()),
                $http.get('/api/ui/groups')
            ])
                .then(function(responses) {
                    console.log('GroupsController - UI API responses received');
                    // Responses: [messages, branding, table, pageHeader, assessmentTypes, groups]
                    $scope.ui = responses[5].data; // groups specific data
                    $scope.ui.messages = responses[0];
                    $scope.ui.branding = responses[1];
                    $scope.ui.table = responses[2];
                    $scope.ui.pageHeader = responses[3];
                    $scope.ui.assessmentTypes = responses[4];
                    $scope.loading = false;
                    $scope.error = null;
                    $scope.$apply(); // Ensure Angular digest cycle runs
                })
                .catch(function(error) {
                    console.error('GroupsController - Failed to fetch UI definition:', error);
                    $scope.error = $scope.ui?.messages?.alerts?.errors?.load_failed || 'Failed to load content';
                    $scope.loading = false;
                    
                    // Comprehensive fallback UI data including all common files structure
                    $scope.ui = {
                        title: 'Groups',
                        description: 'Manage assessment groups',
                        messages: {
                            alerts: {
                                errors: {
                                    load_failed: 'Failed to load data. Please refresh the page.',
                                    save_failed: 'Failed to save changes. Please try again.',
                                    delete_failed: 'Failed to delete item. Please try again.'
                                }
                            },
                            loading: {
                                default: 'Loading...',
                                groups: 'Loading groups...'
                            },
                            confirmations: {
                                delete_group: 'Are you sure you want to delete this group?'
                            }
                        },
                        branding: {
                            appName: 'COECheck',
                            tagline: 'Azure Center of Excellence Assessment Tool',
                            companyName: 'Microsoft'
                        },
                        table: {
                            headers: { name: 'Name', actions: 'Actions' },
                            emptyState: 'No groups available'
                        },
                        pageHeader: {
                            defaultTitle: 'Groups',
                            navigation: { home: 'Home', dashboard: 'Dashboard' }
                        },
                        assessmentTypes: {
                            default: 'General Assessment'
                        },
                        buttons: {
                            add: 'Add New Group',
                            edit: 'Edit',
                            delete: 'Delete'
                        }
                    };
                    $scope.$apply(); // Ensure Angular digest cycle runs
                });
        }

        function loadGroups() {
            $scope.loadingGroups = true;
            GroupFactory.getGroups()
                .then(function(results) {
                    $scope.groups = results;
                    $scope.loadingGroups = false;
                })
                .catch(function(error) {
                    console.error('GroupsController - Failed to load groups:', error);
                    $scope.error = $scope.ui?.messages?.alerts?.errors?.load_failed || 'Failed to load groups';
                    $scope.loadingGroups = false;
                });
        }

        $scope.editGroup = function(group) {
            $location.path('/groups/edit/' + group.id);
        };

        $scope.deleteGroup = function(group) {
            if (confirm($scope.ui?.messages?.confirmations?.delete_group || 'Are you sure you want to delete this group?')) {
                // Implement delete logic here
                console.log('Deleting group:', group);
            }
        };
    }
})();