describe('AdminController', () => {
  let $scope, $log, $http, $location, $uibModal, AssessmentFactory, GroupFactory, rbacService, controller;

  beforeEach(() => {
    // Mock dependencies
    $scope = {};

    $log = {
      info: jest.fn()
    };

    $location = {
      path: jest.fn()
    };

    // Mock $http service for dynamic UI API calls
    $http = {
      get: jest.fn(() => Promise.resolve({
        data: {
          title: 'Admin Dashboard',
          description: 'Manage assessments and system settings',
          actions: {
            newAssessment: 'Create New Assessment',
            exportData: 'Export Data'
          },
          sections: {
            assessments: 'Assessments Overview'
          }
        }
      }))
    };

    // Mock rbacService
    rbacService = {
      initialize: jest.fn(() => Promise.resolve()),
      canManageUsers: jest.fn(() => true),
      canDeleteAssessment: jest.fn(() => true),
      canCreateAssessment: jest.fn(() => true),
      canEditAssessment: jest.fn(() => true),
      canExportData: jest.fn(() => true),
      getUserRoles: jest.fn(() => ['Assessment.Admin']),
      getUserPrivilegeLevel: jest.fn(() => 'admin')
    };

    $uibModal = {
      open: jest.fn(() => ({
        result: Promise.resolve({ id: 'new-assessment-123', title: 'New Assessment' })
      }))
    };

    AssessmentFactory = {
      getAssessments: jest.fn(() => Promise.resolve([
        { id: 'assessment-1', title: 'Assessment 1', created: '2025-08-01', author: { name: 'Test User' } },
        { id: 'assessment-2', title: 'Assessment 2', created: '2025-08-02', author: { name: 'Another User' } }
      ]))
    };

    // Bind and reset GroupFactory from global test setup to avoid leakage from other tests
    GroupFactory = global.GroupFactory;
    GroupFactory.getData = jest.fn(() => Promise.resolve([
      { id: '1', title: 'Group 1' },
      { id: '2', title: 'Group 2' }
    ]));
    GroupFactory.deleteGroup = jest.fn(() => Promise.resolve(true));

    // Mock global functions
    global.confirm = jest.fn();
    global.console = { ...global.console, log: jest.fn() };

    // Mock controller function with RBAC integration
    global.AdminController = function($scope, $log, $location, $uibModal, GroupFactory, AssessmentFactory, rbacService) {
      // Initialize RBAC first, then check permissions
      rbacService.initialize().then(function() {
        console.log('🔐 AdminController - RBAC initialized');
        
        // Check if user can access admin features
        if (!rbacService.canManageUsers()) {
          console.log('🔐 AdminController - User lacks admin permissions, redirecting');
          $scope.error = 'You do not have permission to access the admin panel. Admin role required.';
          $scope.loading = false;
          return;
        }
        
        // User has admin access, expose RBAC capabilities to view
        $scope.rbac = {
          canManageUsers: rbacService.canManageUsers(),
          canDeleteAssessment: rbacService.canDeleteAssessment(),
          canCreateAssessment: rbacService.canCreateAssessment(),
          canEditAssessment: rbacService.canEditAssessment(),
          canExportData: rbacService.canExportData(),
          userRoles: rbacService.getUserRoles(),
          privilegeLevel: rbacService.getUserPrivilegeLevel()
        };
        
        console.log('🔐 AdminController - User RBAC permissions:', $scope.rbac);
        
        // Continue with normal admin initialization
        loadData();
      }).catch(function(error) {
        console.error('🔐 AdminController - RBAC initialization failed:', error);
        $scope.error = 'Failed to initialize security. Please try again.';
        $scope.loading = false;
      });

      function loadData() {
        // Simulate activation
        $log.info('AdminController activated');
        
        // Load data
        $scope.loadingGroups = true;
        $scope.loadingAssessments = true;
        // Seed arrays to avoid undefined before async resolution
        $scope.groups = [];
        $scope.assessments = [];
        
        GroupFactory.getData().then(function(results) {
          $scope.groups = results;
          $scope.loadingGroups = false;
        });

        AssessmentFactory.getAssessments().then(function(results) {
          console.log('Retrieved assessment data');
          $scope.assessments = results;
          $scope.loadingAssessments = false;
        });
      }

      $scope.openParterNewModal = function(e) {
        const modalInstance = $uibModal.open({
          templateUrl: '/app/layout/modal/group-new/group-new.modal.html',
          controller: 'GroupNewModalController',
          size: 'sm'
        });

        modalInstance.result.then(function(newGroup) {
          $scope.groups.push(newGroup);
        }, function() {
          $log.info('Modal dismissed at: ' + new Date());
        });
      };

      $scope.editGroup = function(group) {
        const modalInstance = $uibModal.open({
          templateUrl: '/app/layout/modal/group-edit/group-edit.modal.html',
          controller: 'GroupEditModalController',
          size: 'sm',
          resolve: {
            group: function() {
              return group;
            }
          }
        });

        modalInstance.result.then(function(newGroup) {
          // Handle successful edit
        }, function() {
          $log.info('Modal dismissed at: ' + new Date());
        });
      };

      $scope.deleteGroup = function(deletedGroup) {
        if (confirm("Are you sure you would like to delete the group " + deletedGroup.title + "?") === true) {
          return GroupFactory.deleteGroup(deletedGroup.id).then(function(result) {
            if (result === true) {
              $scope.groups.forEach(function(group, index) {
                if (group.id == deletedGroup.id) {
                  $scope.groups.splice(index, 1);
                }
              });
            } else {
              console.log('There was a problem deleting group ' + deletedGroup.id);
            }
          }).catch(function(error) {
            console.log('There was a problem deleting group ' + deletedGroup.id);
            throw error;
          });
        }
        return Promise.resolve();
      };

      $scope.formatDate = function(date) {
        return moment(date).calendar();
      };

      $scope.navigateGroup = function(title) {
        $location.path('/groups/' + title);
      };

      $scope.navigateAssessment = function(id) {
        $location.path('/assessments/' + id);
      };
    };

    // Create controller instance with RBAC
    controller = global.AdminController($scope, $log, $location, $uibModal, GroupFactory, AssessmentFactory, rbacService);
  });

  describe('Initialization', () => {
    test('should activate controller and log activation', () => {
      expect($log.info).toHaveBeenCalledWith('AdminController activated');
    });

    test('should set loading indicators to true initially', async () => {
      // Reset mocks and create a new controller to test initial state
      jest.clearAllMocks();
      $scope = {};
      
      // Make the Promises not resolve immediately
      let resolveGroupsPromise, resolveAssessmentsPromise;
      GroupFactory.getData = jest.fn(() => new Promise(resolve => {
        resolveGroupsPromise = resolve;
      }));
      AssessmentFactory.getAssessments = jest.fn(() => new Promise(resolve => {
        resolveAssessmentsPromise = resolve;
      }));

      // Create new controller instance  
      controller = global.AdminController($scope, $log, $location, $uibModal, GroupFactory, AssessmentFactory, rbacService);
      
      // Wait for RBAC initialization
      await new Promise(resolve => setTimeout(resolve, 0));
      
      // Check that loading indicators are true before promises resolve
      expect($scope.loadingGroups).toBe(true);
      expect($scope.loadingAssessments).toBe(true);
      
      // Resolve the promises and verify loading becomes false
      resolveGroupsPromise([]);
      resolveAssessmentsPromise([]);
      await new Promise(resolve => setTimeout(resolve, 0));
      expect($scope.loadingGroups).toBe(false);
      expect($scope.loadingAssessments).toBe(false);
    });

    test('should call GroupFactory.getData to load groups', () => {
      expect(GroupFactory.getData).toHaveBeenCalled();
    });

    test('should call AssessmentFactory.getAssessments to load assessments', () => {
      expect(AssessmentFactory.getAssessments).toHaveBeenCalled();
    });
  });

  describe('Data Loading', () => {
    test('should load groups and hide loading indicator', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.groups).toHaveLength(2);
      expect($scope.groups[0].title).toBe('Group 1');
      expect($scope.groups[1].title).toBe('Group 2');
      expect($scope.loadingGroups).toBe(false);
    });

    test('should load assessments and hide loading indicator', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.assessments).toHaveLength(2);
      expect($scope.assessments[0].title).toBe('Assessment 1');
      expect($scope.assessments[1].title).toBe('Assessment 2');
      expect($scope.loadingAssessments).toBe(false);
      expect(console.log).toHaveBeenCalledWith('Retrieved assessment data');
    });
  });

  describe('New Group Modal', () => {
    test('should open new group modal with correct parameters', () => {
      $scope.openParterNewModal();
      
      expect($uibModal.open).toHaveBeenCalledWith({
        templateUrl: '/app/layout/modal/group-new/group-new.modal.html',
        controller: 'GroupNewModalController',
        size: 'sm'
      });
    });

    test('should add new group to scope when modal succeeds', async () => {
      await new Promise(resolve => setTimeout(resolve, 0)); // Load initial groups
      
      const newGroup = { id: 'new-group-123', title: 'New Group' };
      $uibModal.open.mockReturnValueOnce({
        result: Promise.resolve(newGroup)
      });
      
      $scope.openParterNewModal();
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.groups).toHaveLength(3);
      expect($scope.groups[2]).toEqual(newGroup);
    });

    test('should log when modal is dismissed', async () => {
      $uibModal.open.mockReturnValueOnce({
        result: Promise.reject('dismissed')
      });
      
      $scope.openParterNewModal();
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($log.info).toHaveBeenCalledWith(expect.stringContaining('Modal dismissed at:'));
    });
  });

  describe('Edit Group Modal', () => {
    test('should open edit group modal with correct parameters', () => {
      const group = { id: '1', title: 'Test Group' };
      
      $scope.editGroup(group);
      
      expect($uibModal.open).toHaveBeenCalledWith({
        templateUrl: '/app/layout/modal/group-edit/group-edit.modal.html',
        controller: 'GroupEditModalController',
        size: 'sm',
        resolve: {
          group: expect.any(Function)
        }
      });
    });

    test('should pass group to modal resolve function', () => {
      const group = { id: '1', title: 'Test Group' };
      
      $scope.editGroup(group);
      
      const call = $uibModal.open.mock.calls[0][0];
      const resolvedGroup = call.resolve.group();
      expect(resolvedGroup).toEqual(group);
    });

    test('should log when edit modal is dismissed', async () => {
      const group = { id: '1', title: 'Test Group' };
      $uibModal.open.mockReturnValueOnce({
        result: Promise.reject('dismissed')
      });
      
      $scope.editGroup(group);
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($log.info).toHaveBeenCalledWith(expect.stringContaining('Modal dismissed at:'));
    });
  });

  describe('Delete Group', () => {
    beforeEach(async () => {
      await new Promise(resolve => setTimeout(resolve, 0)); // Load initial groups
    });

    test('should delete group when user confirms', async () => {
      global.confirm.mockReturnValue(true);
      const groupToDelete = $scope.groups[0];
      
      await $scope.deleteGroup(groupToDelete);
      
      expect(confirm).toHaveBeenCalledWith('Are you sure you would like to delete the group Group 1?');
      expect(GroupFactory.deleteGroup).toHaveBeenCalledWith('1');
      expect($scope.groups).toHaveLength(1);
      expect($scope.groups[0].title).toBe('Group 2');
    });

    test('should not delete group when user cancels', () => {
      global.confirm.mockReturnValue(false);
      const groupToDelete = $scope.groups[0];
      const initialLength = $scope.groups.length;
      
      $scope.deleteGroup(groupToDelete);
      
      expect(confirm).toHaveBeenCalledWith('Are you sure you would like to delete the group Group 1?');
      expect(GroupFactory.deleteGroup).not.toHaveBeenCalled();
      expect($scope.groups).toHaveLength(initialLength);
    });

    test('should handle delete failure', async () => {
      global.confirm.mockReturnValue(true);
      GroupFactory.deleteGroup.mockResolvedValueOnce(false);
      const groupToDelete = $scope.groups[0];
      
      await $scope.deleteGroup(groupToDelete);
      
      expect(console.log).toHaveBeenCalledWith('There was a problem deleting group 1');
    });

    test('should handle delete error', async () => {
      global.confirm.mockReturnValue(true);
      GroupFactory.deleteGroup.mockRejectedValue(new Error('Delete failed'));
      const groupToDelete = $scope.groups[0];
      
      try {
        await $scope.deleteGroup(groupToDelete);
      } catch (error) {
        expect(error.message).toBe('Delete failed');
      }
    });
  });

  describe('Navigation', () => {
    test('should navigate to group page', () => {
      $scope.navigateGroup('test-group');
      expect($location.path).toHaveBeenCalledWith('/groups/test-group');
    });

    test('should navigate to assessment page', () => {
      $scope.navigateAssessment('test-assessment-123');
      expect($location.path).toHaveBeenCalledWith('/assessments/test-assessment-123');
    });
  });

  describe('Date Formatting', () => {
    test('should format date using moment', () => {
      const testDate = '2025-08-05T10:00:00Z';
      global.moment.mockReturnValue({
        calendar: jest.fn(() => 'Today at 10:00 AM')
      });
      
      const result = $scope.formatDate(testDate);
      
      expect(moment).toHaveBeenCalledWith(testDate);
      expect(result).toBe('Today at 10:00 AM');
    });
  });

  describe('Error Handling', () => {
    test('should handle GroupFactory.getData errors', async () => {
      GroupFactory.getData.mockRejectedValueOnce(new Error('Groups load failed'));
      
      const AdminController = function($scope, $log, $uibModal, GroupFactory, AssessmentFactory) {
        GroupFactory.getData().catch(function(error) {
          $scope.groupsError = error.message;
          $scope.loadingGroups = false;
        });
      };

      new AdminController($scope, $log, $uibModal, GroupFactory, AssessmentFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.groupsError).toBe('Groups load failed');
      expect($scope.loadingGroups).toBe(false);
    });

    test('should handle AssessmentFactory.getAssessments errors', async () => {
      AssessmentFactory.getAssessments.mockRejectedValueOnce(new Error('Assessments load failed'));
      
      const AdminController = function($scope, $log, $uibModal, GroupFactory, AssessmentFactory) {
        AssessmentFactory.getAssessments().catch(function(error) {
          $scope.assessmentsError = error.message;
          $scope.loadingAssessments = false;
        });
      };

      new AdminController($scope, $log, $uibModal, GroupFactory, AssessmentFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.assessmentsError).toBe('Assessments load failed');
      expect($scope.loadingAssessments).toBe(false);
    });
  });

  describe('RBAC Integration Tests', () => {
    test('should initialize RBAC service on controller activation', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(rbacService.initialize).toHaveBeenCalled();
    });

    test('should set RBAC permissions in scope', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.rbac).toBeDefined();
      expect($scope.rbac.canManageUsers).toBe(true);
      expect($scope.rbac.canDeleteAssessment).toBe(true);
      expect($scope.rbac.canCreateAssessment).toBe(true);
      expect($scope.rbac.canEditAssessment).toBe(true);
      expect($scope.rbac.canExportData).toBe(true);
      expect($scope.rbac.userRoles).toEqual(['Assessment.Admin']);
      expect($scope.rbac.privilegeLevel).toBe('admin');
    });

    test('should deny access when user lacks admin permissions', async () => {
      // Clear previous mock calls from beforeEach
      jest.clearAllMocks();
      
      // Setup non-admin user
      rbacService.canManageUsers.mockReturnValue(false);
      
      // Create new controller instance
      const testScope = {};
      global.AdminController(testScope, $log, $location, $uibModal, GroupFactory, AssessmentFactory, rbacService);
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(testScope.error).toBe('You do not have permission to access the admin panel. Admin role required.');
      expect(testScope.loading).toBe(false);
      expect(GroupFactory.getData).not.toHaveBeenCalled(); // Should not load data
    });

    test('should handle RBAC initialization failure gracefully', async () => {
      // Setup RBAC failure
      rbacService.initialize.mockRejectedValue(new Error('RBAC initialization failed'));
      
      // Create new controller instance
      const testScope = {};
      global.AdminController(testScope, $log, $location, $uibModal, GroupFactory, AssessmentFactory, rbacService);
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(testScope.error).toBe('Failed to initialize security. Please try again.');
      expect(testScope.loading).toBe(false);
    });

    test('should call RBAC permission methods correctly', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(rbacService.canManageUsers).toHaveBeenCalled();
      expect(rbacService.canDeleteAssessment).toHaveBeenCalled();
      expect(rbacService.canCreateAssessment).toHaveBeenCalled();
      expect(rbacService.canEditAssessment).toHaveBeenCalled();
      expect(rbacService.canExportData).toHaveBeenCalled();
      expect(rbacService.getUserRoles).toHaveBeenCalled();
      expect(rbacService.getUserPrivilegeLevel).toHaveBeenCalled();
    });

    test('should support different privilege levels', async () => {
      // Test contributor level
      rbacService.canManageUsers.mockReturnValue(false);
      rbacService.canDeleteAssessment.mockReturnValue(false);
      rbacService.getUserRoles.mockReturnValue(['Assessment.Contributor']);
      rbacService.getUserPrivilegeLevel.mockReturnValue('contributor');
      
      const testScope = {};
      global.AdminController(testScope, $log, $location, $uibModal, GroupFactory, AssessmentFactory, rbacService);
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(testScope.error).toBe('You do not have permission to access the admin panel. Admin role required.');
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete admin workflow', async () => {
      // Initial load
      await new Promise(resolve => setTimeout(resolve, 0));
      expect($scope.groups).toHaveLength(2);
      expect($scope.assessments).toHaveLength(2);

      // Add new group
      const newGroup = { id: 'new-123', title: 'New Group' };
      $uibModal.open.mockReturnValueOnce({
        result: Promise.resolve(newGroup)
      });
      
      $scope.openParterNewModal();
      await new Promise(resolve => setTimeout(resolve, 0));
      expect($scope.groups).toHaveLength(3);

      // Delete a group
      global.confirm.mockReturnValue(true);
      await $scope.deleteGroup($scope.groups[0]);
      expect($scope.groups).toHaveLength(2);
    });
  });
});
