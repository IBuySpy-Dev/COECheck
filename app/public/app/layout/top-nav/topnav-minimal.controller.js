(function() {
    'use strict';
    
    angular
        .module('app')
        .controller('TopNavControllerMinimal', TopNavControllerMinimal);

    TopNavControllerMinimal.$inject = ['$scope'];

    function TopNavControllerMinimal($scope) {
        $scope.testMessage = 'Minimal controller works!';
        
        $scope.testFunction = function() {
            alert('Minimal function works!');
        };
    }
})();
