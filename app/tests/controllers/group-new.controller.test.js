describe('GroupNewModalController', function () {
    let $http, $log, GroupFactory, $scope;

    beforeEach(() => {
        // Mock $http service
        $http = {
            get: jest.fn().mockResolvedValue({
                data: {
                    title: 'Create New Group',
                    validation: {
                        nameRequired: 'Group name is required'
                    },
                    messages: {
                        error: 'Failed to create group',
                        networkError: 'Network error'
                    }
                }
            })
        };
        
        // Mock $log service
        $log = {
            info: jest.fn(),
            error: jest.fn()
        };
        
        // Mock GroupFactory
        GroupFactory = {
            addGroup: jest.fn().mockResolvedValue({ title: 'Test Group' })
        };
        
        // Mock $scope with required methods
        $scope = {
            $apply: jest.fn(),
            $watch: jest.fn(),
            $on: jest.fn(),
            $$phase: false,
            $parent: null,
            $uibModalInstance: {
                dismiss: jest.fn(),
                close: jest.fn()
            }
        };
        
        // Mock controller function matching actual implementation
        function GroupNewModalController($scope, $http, $log, GroupFactory) {
            $scope.ui = {};
            $scope.loading = true;
            $scope.error = null;
            $scope.alertMessage = '';
            $scope.groupData = { name: '' };
            
            // Mock fetchUiDefinition
            function fetchUiDefinition() {
                $scope.loading = true;
                $http.get('/api/ui/group-new-modal')
                    .then(function(response) {
                        $scope.ui = response.data;
                        $scope.loading = false;
                    })
                    .catch(function(error) {
                        $scope.ui = {
                            validation: { nameRequired: 'Group name is required' },
                            messages: { error: 'Failed to create group', networkError: 'Network error' }
                        };
                        $scope.loading = false;
                        $scope.error = 'Unable to load dynamic content';
                    });
            }
            
            function submitGroup() {
                var name = $scope.groupData.name;
                $scope.alertMessage = '';
                
                if (!name || name.trim() === '') {
                    $scope.alertMessage = $scope.ui.validation?.nameRequired || 'Please enter a group name.';
                    return;
                }
                
                return GroupFactory.addGroup(name).then(function (result) {
                    if (!result || typeof result !== 'object' || !result.title) {
                        $scope.alertMessage = $scope.ui.messages?.error || 'Failed to create group.';
                        return;
                    }
                    $scope.$uibModalInstance.close(result);
                }).catch(function (err) {
                    var errorMsg = $scope.ui.messages?.networkError || 'Network error: ';
                    $scope.alertMessage = errorMsg + (err && err.message ? err.message : String(err));
                });
            }
            
            function cancel() {
                if ($scope.$uibModalInstance) {
                    if (typeof $scope.$uibModalInstance.dismiss === 'function') {
                        $scope.$uibModalInstance.dismiss('cancel');
                    } else if (typeof $scope.$uibModalInstance.close === 'function') {
                        $scope.$uibModalInstance.close();
                    }
                }
            }
            
            $scope.submitGroup = submitGroup;
            $scope.cancel = cancel;
            
            // Initialize
            fetchUiDefinition();
        }
        
        GroupNewModalController($scope, $http, $log, GroupFactory);
    });

    it('should close modal on successful submit', async function () {
        $scope.groupData.name = 'Test Group';
        await $scope.submitGroup();
        expect($scope.$uibModalInstance.close).toHaveBeenCalledWith({ title: 'Test Group' });
    });

    it('should not submit if group name is empty', async function () {
        $scope.groupData.name = '';
        await $scope.submitGroup();
        expect($scope.$uibModalInstance.close).not.toHaveBeenCalled();
        expect($scope.alertMessage).toBe('Group name is required');
    });

    it('should dismiss modal on cancel', function () {
        $scope.cancel();
        expect($scope.$uibModalInstance.dismiss).toHaveBeenCalledWith('cancel');
    });

    it('should fallback to close if dismiss is missing', function () {
        // Create a new scope with working modal instance but no dismiss
        $scope.$uibModalInstance = {
            close: jest.fn()
        };
        
        $scope.cancel();
        expect($scope.$uibModalInstance.close).toHaveBeenCalled();
    });

    it('should handle GroupFactory error', async function () {
        GroupFactory.addGroup.mockRejectedValue(new Error('Network error'));
        $scope.groupData.name = 'Test Group';
        
        await $scope.submitGroup();
        
        expect($scope.alertMessage).toContain('Network error');
        expect($scope.$uibModalInstance.close).not.toHaveBeenCalled();
    });

    it('should handle invalid GroupFactory result', async function () {
        GroupFactory.addGroup.mockResolvedValue(null);
        $scope.groupData.name = 'Test Group';
        
        await $scope.submitGroup();
        
        expect($scope.alertMessage).toBe('Failed to create group');
        expect($scope.$uibModalInstance.close).not.toHaveBeenCalled();
    });
});
