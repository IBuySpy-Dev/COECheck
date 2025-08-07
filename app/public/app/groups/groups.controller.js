(function() {
    'use strict';

    angular
        .module('app')
        .controller('GroupsController', GroupsController);

    GroupsController.$inject = ['$scope', '$location', '$log', 'GroupFactory', 'AssessmentFactory'];
    function GroupsController($scope, $location, $log, GroupFactory, AssessmentFactory) {
        var vm = this;

        activate();

        ////////////////

        $scope.navigate = function(name) {
            $location.path('/groups/' + name);
        };

        function activate() {
            // show loading indicator immediately
            $scope.loading = true;
            
            $log.info('GroupsController Activated');
            getData();

        }

        function getData() {
            // loading indicator already set in activate()

            GroupFactory.getData().then(function(results) {

                // store the results in the scope
                $scope.groups = results;

                // hide loading indicator
                $scope.loading = false;

            });

        }

    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = GroupsController;
    }

})();