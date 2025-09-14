(function () {
  'use strict';

  angular.module('app').controller('LayoutController', LayoutController);

  LayoutController.$inject = ['$scope', '$rootScope', '$window'];

  function LayoutController($scope, $rootScope, $window) {
    console.log('🎨 LayoutController: Initializing layout state management');

    // Initialize sidebar state from localStorage or default to true (open)
    var savedState = $window.localStorage.getItem('sidebarOpen');
    $scope.sidebarOpen = savedState !== null ? savedState === 'true' : true;

    console.log('🎨 LayoutController: Initial sidebar state:', $scope.sidebarOpen);

    // Listen for sidebar state changes from any component
    $rootScope.$on('sidebarStateChanged', function(event, isOpen) {
      $scope.sidebarOpen = isOpen;
      console.log('🎨 LayoutController: Sidebar state changed to:', isOpen);
      
      // Ensure persistence is handled
      $window.localStorage.setItem('sidebarOpen', isOpen.toString());
    });

    console.log('🎨 LayoutController: Layout state management initialized successfully');
  }
})();
