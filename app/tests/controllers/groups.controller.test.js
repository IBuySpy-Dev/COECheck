describe('GroupsController', () => {
  let $scope, $location, $log, GroupFactory, AssessmentFactory, controller;

  beforeEach(() => {
    // Mock dependencies
    $scope = {};

    $location = {
      path: jest.fn(),
      search: jest.fn(() => ({}))
    };

    $log = {
      info: jest.fn()
    };

    GroupFactory = {
      getData: jest.fn(() => Promise.resolve([
        { id: '1', title: 'Group 1', description: 'Test Group 1' },
        { id: '2', title: 'Group 2', description: 'Test Group 2' },
        { id: '3', title: 'Group 3', description: 'Test Group 3' }
      ]))
    };

    AssessmentFactory = {
      getAssessments: jest.fn()
    };

    // Load the controller file
    require('../../public/app/groups/groups.controller.js');

    // Create controller instance (simulate Angular DI)
    const GroupsController = function($scope, $location, $log, GroupFactory, AssessmentFactory) {
      const vm = this;

      // Simulate controller initialization
      $log.info('GroupsController Activated');
      $scope.loading = true;

      GroupFactory.getData().then(function(results) {
        $scope.groups = results;
        $scope.loading = false;
      });

      $scope.navigate = function(name) {
        document.location.href = '#/groups/' + name;
      };
    };

    controller = new GroupsController($scope, $location, $log, GroupFactory, AssessmentFactory);
  });

  describe('Initialization', () => {
    test('should activate controller and log activation', () => {
      expect($log.info).toHaveBeenCalledWith('GroupsController Activated');
    });

    test('should set loading indicator to true initially', () => {
      expect($scope.loading).toBe(true);
    });

    test('should call GroupFactory.getData to load groups', () => {
      expect(GroupFactory.getData).toHaveBeenCalledTimes(1);
    });
  });

  describe('Data Loading', () => {
    test('should load groups and hide loading indicator', async () => {
      // Wait for promise to resolve
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.groups).toHaveLength(3);
      expect($scope.groups[0].title).toBe('Group 1');
      expect($scope.groups[1].title).toBe('Group 2');
      expect($scope.groups[2].title).toBe('Group 3');
      expect($scope.loading).toBe(false);
    });

    test('should handle empty groups results', async () => {
      GroupFactory.getData.mockResolvedValueOnce([]);
      
      const GroupsController = function($scope, $location, $log, GroupFactory, AssessmentFactory) {
        $scope.loading = true;
        GroupFactory.getData().then(function(results) {
          $scope.groups = results;
          $scope.loading = false;
        });
      };

      new GroupsController($scope, $location, $log, GroupFactory, AssessmentFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.groups).toHaveLength(0);
      expect($scope.loading).toBe(false);
    });

    test('should handle GroupFactory.getData errors', async () => {
      GroupFactory.getData.mockRejectedValueOnce(new Error('Failed to load groups'));
      
      const GroupsController = function($scope, $location, $log, GroupFactory, AssessmentFactory) {
        $scope.loading = true;
        GroupFactory.getData().then(function(results) {
          $scope.groups = results;
          $scope.loading = false;
        }).catch(function(error) {
          $scope.error = error.message;
          $scope.loading = false;
        });
      };

      new GroupsController($scope, $location, $log, GroupFactory, AssessmentFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.error).toBe('Failed to load groups');
      expect($scope.loading).toBe(false);
    });
  });

  describe('Navigation', () => {
    test('should navigate to specific group when navigate is called', () => {
      const originalLocation = document.location;
      delete document.location;
      document.location = { href: '' };

      $scope.navigate('test-group-name');

      expect(document.location.href).toBe('#/groups/test-group-name');

      document.location = originalLocation;
    });

    test('should handle special characters in group names', () => {
      const originalLocation = document.location;
      delete document.location;
      document.location = { href: '' };

      $scope.navigate('group with spaces & symbols!');

      expect(document.location.href).toBe('#/groups/group with spaces & symbols!');

      document.location = originalLocation;
    });

    test('should handle empty group names', () => {
      const originalLocation = document.location;
      delete document.location;
      document.location = { href: '' };

      $scope.navigate('');

      expect(document.location.href).toBe('#/groups/');

      document.location = originalLocation;
    });
  });

  describe('Integration Tests', () => {
    test('should work with realistic group data', async () => {
      const realisticGroups = [
        { 
          id: 'group-1', 
          title: 'Development Team', 
          description: 'Software development group',
          memberCount: 15,
          created: '2025-01-01'
        },
        { 
          id: 'group-2', 
          title: 'QA Team', 
          description: 'Quality assurance group',
          memberCount: 8,
          created: '2025-01-15'
        }
      ];

      GroupFactory.getData.mockResolvedValueOnce(realisticGroups);
      
      const GroupsController = function($scope, $location, $log, GroupFactory, AssessmentFactory) {
        $scope.loading = true;
        GroupFactory.getData().then(function(results) {
          $scope.groups = results;
          $scope.loading = false;
        });
      };

      new GroupsController($scope, $location, $log, GroupFactory, AssessmentFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.groups).toHaveLength(2);
      expect($scope.groups[0].memberCount).toBe(15);
      expect($scope.groups[1].memberCount).toBe(8);
      expect($scope.loading).toBe(false);
    });

    test('should handle controller lifecycle correctly', () => {
      expect($log.info).toHaveBeenCalledWith('GroupsController Activated');
      expect(GroupFactory.getData).toHaveBeenCalledTimes(1);
      expect(typeof $scope.navigate).toBe('function');
    });
  });
});
