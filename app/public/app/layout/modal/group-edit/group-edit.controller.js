(function() {
    'use strict';

    angular
        .module('app')
        .controller('GroupEditModalController', GroupEditModalController);

    GroupEditModalController.$inject = ['$scope', '$log', '$http', 'GroupFactory'];

    function GroupEditModalController($scope, $log, $http, GroupFactory) {
        
        // Initialize loading state
        $scope.loading = true;
        
        // Fetch UI definition with comprehensive fallback
        function fetchUiDefinition() {
            $http.get('/api/ui/group-edit-modal')
                .then(function(response) {
                    $scope.ui = response.data;
                    $scope.loading = false;
                    activate();
                })
                .catch(function(error) {
                    $log.warn('Failed to load UI definition for group edit modal, using fallback');
                    // Comprehensive fallback for group edit modal
                    $scope.ui = {
                        title: 'Edit Group',
                        description: 'Modify the group details',
                        form: {
                            fields: {
                                name: {
                                    label: 'Group Name',
                                    placeholder: 'Enter group name...',
                                    helpText: 'Update the name for this group'
                                }
                            },
                            buttons: {
                                save: 'Save Changes',
                                cancel: 'Cancel'
                            }
                        },
                        validation: {
                            nameRequired: 'Please enter a group name.',
                            nameMinLength: 'Group name must be at least 2 characters long.',
                            nameMaxLength: 'Group name cannot exceed 50 characters.',
                            nameInvalid: 'Group name contains invalid characters.'
                        },
                        messages: {
                            success: 'Group updated successfully!',
                            error: 'Failed to update group.',
                            networkError: 'Error updating group: ',
                            processing: 'Updating group...',
                            noChanges: 'No changes were made.',
                            confirmSave: 'Are you sure you want to save these changes?'
                        },
                        accessibility: {
                            closeButton: 'Close dialog',
                            formLabel: 'Edit group form',
                            nameFieldLabel: 'Group name input field',
                            saveButtonLabel: 'Save group changes',
                            cancelButtonLabel: 'Cancel group editing'
                        },
                        modal: {
                            size: 'md',
                            backdrop: true,
                            keyboard: true,
                            focus: true,
                            animation: true
                        },
                        metadata: {
                            version: '1.0.0',
                            lastUpdated: '2024-01-15',
                            pageType: 'modal',
                            category: 'group-management'
                        }
                    };
                    $scope.loading = false;
                    activate();
                });
        }

        // Initialize the controller
        fetchUiDefinition();

        function activate() {

            $log.info('GroupEditModalController Activated');
            
            $scope.edittedGroup = {};
            $scope.edittedGroup.title = $scope.group.title;

        }

        $scope.submitGroup = function() {
            
            $scope.group.title = $scope.edittedGroup.title;
            console.log('Starting edit group process');

            // use factory to create new group
            GroupFactory.editGroup($scope.group).then(function(result) {

                if (result === false || !result) {
                    console.log($scope.ui.messages?.error || 'There was an issue editing the group');
                    $scope.alertMessage = $scope.ui.messages?.error || 'Failed to update group.';
                }
                else {
                    console.log(($scope.ui.messages?.success || 'Successfully edited a group now named "') + result.title + '"');
                }

                // close modal
                $scope.$uibModalInstance.close(result);

            }).catch(function(error) {
                console.error('Error editing group:', error);
                var errorMsg = ($scope.ui.messages?.networkError || 'Error updating group: ') + (error && error.message ? error.message : error);
                $scope.alertMessage = errorMsg;
                // You can also display an error message to the user here
                // For now, just close the modal
                $scope.$uibModalInstance.dismiss('error');
            });

        };

        $scope.cancel = function() {
            $scope.$uibModalInstance.dismiss('cancel');
        };

    }

})();
