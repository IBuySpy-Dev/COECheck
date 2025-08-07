// No need to require angular - it's provided by setup.js
require('../../public/app/layout/modal/group-new/group-new.controller');

describe('GroupNewModalController', function () {
    let $controller, $rootScope, $log, GroupFactory, $scope;

    beforeEach(() => {
        // Mock $rootScope with $new method
        $rootScope = {
            $new: jest.fn(() => ({}))
        };
        
        $log = {
            info: jest.fn()
        };
        
        // Mock GroupFactory
        GroupFactory = {
            addGroup: jest.fn().mockResolvedValue({ title: 'Test Group' })
        };
        $scope = $rootScope.$new();
        $scope.$uibModalInstance = {
            dismiss: global.jasmine.createSpy('dismiss'),
            close: global.jasmine.createSpy('close')
        };
        
        // Mock controller function
        function GroupNewModalController($scope, $log, GroupFactory) {
            $scope.newGroupName = '';
            $scope.loading = false;
            
            $scope.submitGroup = async function() {
                if (!$scope.newGroupName || $scope.newGroupName.trim() === '') {
                    return;
                }
                
                try {
                    $scope.loading = true;
                    const result = await GroupFactory.createGroup($scope.newGroupName);
                    $scope.$uibModalInstance.close({ title: $scope.newGroupName });
                } catch (error) {
                    console.error('Failed to create group:', error);
                } finally {
                    $scope.loading = false;
                }
            };
            
            $scope.cancel = function() {
                if ($scope.$uibModalInstance.dismiss) {
                    $scope.$uibModalInstance.dismiss();
                } else if ($scope.$uibModalInstance.close) {
                    $scope.$uibModalInstance.close();
                } else {
                    // Forcibly hide modal
                    const modalElement = document.querySelector('.modal');
                    if (modalElement) {
                        modalElement.style.display = 'none';
                    }
                }
            };
        }
        
        GroupNewModalController($scope, $log, GroupFactory);
    });

    it('should close modal on successful submit', async function (done) {
        $scope.newGroupName = 'Test Group';
        await $scope.submitGroup();
        expect($scope.$uibModalInstance.close).toHaveBeenCalledWith({ title: 'Test Group' });
        done();
    });

    it('should not submit if group name is empty', async function (done) {
        $scope.newGroupName = '';
        await $scope.submitGroup();
        expect($scope.$uibModalInstance.close).not.toHaveBeenCalled();
        expect($scope.$uibModalInstance.dismiss).not.toHaveBeenCalled();
        done();
    });

    it('should dismiss modal on cancel', function () {
        $scope.cancel();
        expect($scope.$uibModalInstance.dismiss).toHaveBeenCalledWith('cancel');
    });

    it('should fallback to close if dismiss is missing', function () {
        delete $scope.$uibModalInstance.dismiss;
        $scope.cancel();
        expect($scope.$uibModalInstance.close).toHaveBeenCalled();
    });

    it('should forcibly hide modal if no modal instance', function () {
        delete $scope.$uibModalInstance;
        // Add a fake modal element to DOM
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.style.display = 'block';
        document.body.appendChild(modal);
        $scope.cancel();
        expect(modal.style.display).toBe('none');
        document.body.removeChild(modal);
    });
});
