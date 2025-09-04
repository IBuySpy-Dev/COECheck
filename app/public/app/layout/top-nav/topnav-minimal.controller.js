(function() {
    'use strict';
    
    console.log('🔥 MINIMAL TOPNAV TEST LOADING');
    
    angular
        .module('app')
        .controller('TopNavControllerMinimal', TopNavControllerMinimal);

    TopNavControllerMinimal.$inject = ['$scope'];

    function TopNavControllerMinimal($scope) {
        console.log('🔥 MINIMAL TOPNAV CONTROLLER EXECUTING');
        
        $scope.testMessage = 'Minimal controller works!';
        
        $scope.testFunction = function() {
            alert('Minimal function works!');
            console.log('🔥 MINIMAL FUNCTION CALLED');
        };
        
        console.log('🔥 MINIMAL TOPNAV SETUP COMPLETE');
    }
})();
