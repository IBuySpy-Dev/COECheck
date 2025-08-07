(function () {
    'use strict';

    angular
        .module('app')
        .controller('GroupNewModalController', GroupNewModalController);

    GroupNewModalController.$inject = ['$scope', '$http', '$log', 'GroupFactory'];

    function GroupNewModalController($scope, $http, $log, GroupFactory) {
        console.log('[Modal] Controller initializing. Scope:', $scope);
        console.log('[Modal] Scope parent:', $scope.$parent);
        console.log('[Modal] Scope root:', $scope.$root);
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        // Initialize the controller
        activate();

        function activate() {
            fetchUiDefinition();
            
            // Find and set the modalScope to ensure alertMessage is accessible to ng-include
            var modalScope = $scope;
            // If we're inside ng-include, go up one level to the modal scope
            if ($scope.$parent && $scope.$parent.$uibModalInstance) {
                modalScope = $scope.$parent;
            }
            console.log('[Modal] Using modalScope:', modalScope);
            
            // Initialize alertMessage on the correct scope level
            $scope.alertMessage = '';
            modalScope.alertMessage = '';
            
            // Set up bidirectional sync for alertMessage
            $scope.$watch('alertMessage', function(newVal) {
                if (modalScope !== $scope) {
                    modalScope.alertMessage = newVal;
                }
            });
            
            if (modalScope !== $scope) {
                modalScope.$watch('alertMessage', function(newVal) {
                    $scope.alertMessage = newVal;
                });
            }
        }

        function fetchUiDefinition() {
            $scope.loading = true;
            
            $http.get('/api/ui/group-new-modal')
                .then(function(response) {
                    console.log('GroupNewModalController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                })
                .catch(function(error) {
                    console.error('GroupNewModalController - UI API failed, using fallback:', error);
                    // Comprehensive fallback data for new group modal
                    $scope.ui = {
                        title: 'Create New Group',
                        description: 'Create a new group to organize your assessments and team members.',
                        form: {
                            nameLabel: 'Group Name',
                            namePlaceholder: 'Enter a descriptive name for your group',
                            nameHelp: 'Choose a clear, meaningful name that identifies this group\'s purpose or team.',
                            descriptionLabel: 'Description (Optional)',
                            descriptionPlaceholder: 'Provide additional details about this group',
                            descriptionHelp: 'Add context about who should be in this group and its purpose.'
                        },
                        buttons: {
                            create: 'Create Group',
                            cancel: 'Cancel',
                            creating: 'Creating...'
                        },
                        validation: {
                            nameRequired: 'Group name is required',
                            nameMinLength: 'Group name must be at least 3 characters',
                            nameMaxLength: 'Group name cannot exceed 50 characters',
                            namePattern: 'Group name can only contain letters, numbers, spaces, and basic punctuation'
                        },
                        messages: {
                            success: 'Group created successfully!',
                            error: 'Failed to create group. Please try again.',
                            networkError: 'Network error. Please check your connection and try again.'
                        }
                    };
                    $scope.loading = false;
                    $scope.error = 'Unable to load dynamic content. Using default content.';
                });
        }
        
        // Ensure $uibModalInstance is available
        var modalScope = $scope;
        if ($scope.$parent && $scope.$parent.$uibModalInstance) {
            modalScope = $scope.$parent;
        }
        
        if (!$scope.$uibModalInstance) {
            $scope.$uibModalInstance = modalScope.$uibModalInstance;
        }
        
        // Initialize the group data object
        $scope.groupData = { name: '' };
        
        console.log('[Modal] Final $uibModalInstance:', $scope.$uibModalInstance);

        // Add keyboard event listener for Escape key
        function handleKeydown(event) {
            if (event.key === 'Escape' || event.keyCode === 27) {
                $scope.$apply(function() {
                    cancel();
                });
            }
        }
        
        // Add event listener when modal opens
        document.addEventListener('keydown', handleKeydown);
        
        // Clean up event listener when scope is destroyed
        $scope.$on('$destroy', function() {
            document.removeEventListener('keydown', handleKeydown);
        });

        // Define controller functions
        function submitGroup() {
            console.log('[Modal] Submit button clicked - starting submitGroup');
            console.log('[Modal] Current scope:', $scope);
            console.log('[Modal] Modal instance:', $scope.$uibModalInstance);
            
            var name = $scope.groupData.name;
            console.log('[Modal] Group name entered:', name);
            
            // Find the correct scope for alertMessage (the one ng-include can see)
            var alertScope = $scope;
            if ($scope.$parent && $scope.$parent.$uibModalInstance) {
                alertScope = $scope.$parent;
            }
            
            // Clear previous alert message
            $scope.alertMessage = '';
            alertScope.alertMessage = '';
            console.log('[Modal] Cleared alertMessage');
            
            if (!name || name.trim() === '') {
                $log.error('[Modal] No group name entered');
                var errorMsg = $scope.ui.validation?.nameRequired || 'Please enter a group name.';
                $scope.alertMessage = errorMsg;
                alertScope.alertMessage = errorMsg;
                console.log('[Modal] Set alertMessage to:', errorMsg);
                
                // Force digest cycle if not already in progress
                if (!$scope.$$phase) {
                    $scope.$apply();
                }
                return;
            }
            
            if (!$scope.$uibModalInstance || typeof $scope.$uibModalInstance.dismiss !== 'function' || typeof $scope.$uibModalInstance.close !== 'function') {
                $log.error('[Modal] $uibModalInstance is missing or invalid on $scope', $scope.$uibModalInstance);
                var errorMsg = 'Modal instance error.';
                $scope.alertMessage = errorMsg;
                alertScope.alertMessage = errorMsg;
                console.log('[Modal] Set alertMessage to modal instance error:', errorMsg);
                
                // Force digest cycle if not already in progress
                if (!$scope.$$phase) {
                    $scope.$apply();
                }
                return;
            }
            GroupFactory.addGroup(name).then(function (result) {
                console.log('[Modal] GroupFactory.addGroup resolved:', result);
                if (!result || typeof result !== 'object' || !result.title) {
                    $log.error('[Modal] addGroup returned invalid result:', result);
                    var errorMsg = $scope.ui.messages?.error || 'Failed to create group. (Is the backend running?)';
                    $scope.alertMessage = errorMsg;
                    var alertScope = $scope;
                    if ($scope.$parent && $scope.$parent.$uibModalInstance) {
                        alertScope = $scope.$parent;
                        alertScope.alertMessage = errorMsg;
                    }
                    
                    // Force digest cycle if not already in progress
                    if (!$scope.$$phase) {
                        $scope.$apply();
                    }
                    return;
                }
                $scope.$uibModalInstance.close(result);
            }).catch(function (err) {
                $log.error('[Modal] addGroup error:', err);
                var errorMsg = ($scope.ui.messages?.networkError || 'Error creating group: ') + (err && err.message ? err.message : err);
                $scope.alertMessage = errorMsg;
                var alertScope = $scope;
                if ($scope.$parent && $scope.$parent.$uibModalInstance) {
                    alertScope = $scope.$parent;
                    alertScope.alertMessage = errorMsg;
                }
                
                // Force digest cycle if not already in progress
                if (!$scope.$$phase) {
                    $scope.$apply();
                }
            });
        }

        function cancel() {
            $log.info('[Modal] Cancel button clicked. $uibModalInstance:', $scope.$uibModalInstance);
            try {
                if ($scope.$uibModalInstance) {
                    if (typeof $scope.$uibModalInstance.dismiss === 'function') {
                        $scope.$uibModalInstance.dismiss('cancel');
                    } else if (typeof $scope.$uibModalInstance.close === 'function') {
                        $scope.$uibModalInstance.close();
                    } else {
                        $log.error('[Modal] $uibModalInstance has no dismiss/close method on cancel', $scope.$uibModalInstance);
                    }
                } else {
                    $log.warn('[Modal] $uibModalInstance is undefined on cancel');
                }
            } catch (e) {
                $log.error('[Modal] Exception in cancel:', e);
            }
            // Always forcibly remove modal from DOM after a short delay (in case Bootstrap modal events fail)
            setTimeout(function() {
                var modalEl = document.querySelector('.modal.show');
                if (modalEl && modalEl.parentNode) {
                    modalEl.parentNode.removeChild(modalEl);
                    $log.warn('[Modal] Modal element forcibly removed from DOM after cancel.');
                }
                // Remove any lingering backdrops
                var backdrops = document.querySelectorAll('.modal-backdrop');
                backdrops.forEach(function(bd) {
                    if (bd.parentNode) bd.parentNode.removeChild(bd);
                });
            }, 350);
        }

        // Assign functions to scope
        $scope.submitGroup = submitGroup;
        $scope.cancel = cancel;
        
        // Also assign to modal scope if we're in ng-include
        if ($scope.$parent && $scope.$parent.$uibModalInstance) {
            $scope.$parent.submitGroup = submitGroup;
            $scope.$parent.cancel = cancel;
        }

    }

})();
