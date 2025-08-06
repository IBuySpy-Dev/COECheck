const angular = require('angular');
require('../../public/app/layout/modal/group-new/group-new.controller');

describe('GroupNewModalController', function () {
    let $controller, $rootScope, $log, GroupFactory, $scope;

    beforeEach(() => {
        angular.mock.module('app');
        angular.mock.inject(function(_$controller_, _$rootScope_, _$log_) {
            $controller = _$controller_;
            $rootScope = _$rootScope_;
            $log = _$log_;
        });
        // Mock GroupFactory
        GroupFactory = {
            addGroup: jasmine.createSpy('addGroup').and.returnValue(Promise.resolve({ title: 'Test Group' }))
        };
        $scope = $rootScope.$new();
        $scope.$uibModalInstance = {
            dismiss: jasmine.createSpy('dismiss'),
            close: jasmine.createSpy('close')
        };
        $controller('GroupNewModalController', { $scope, $log, GroupFactory });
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
