(function() {
    'use strict';

    angular
        .module('app')
        .controller('GroupEditModalController', GroupEditModalController);

    GroupEditModalController.$inject = ['$scope', '$log', 'GroupFactory'];

    function GroupEditModalController($scope, $log, GroupFactory) {

        activate();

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

                if (result === false) {
                    console.log('There was an issue editing the group');
                }
                else {
                    console.log('Successfully edited a group now named "' + result.title + '"');
                }

                // close modal
                $scope.$uibModalInstance.close(result);

            });

        };

        $scope.cancel = function() {
            $scope.$uibModalInstance.dismiss('cancel');
        };

    }

})();
