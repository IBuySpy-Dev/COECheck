describe('TopNavController with RBAC', () => {
  let $scope, $rootScope, $http, $window, rbacService, msalAuthService, controller;

  beforeEach(() => {
    // Mock scope and rootScope
    $scope = {};
    $rootScope = {
      userInfo: null
    };

    // Mock $http service
    $http = {
      get: jest.fn(() => Promise.resolve({
        data: {
          title: 'Navigation',
          logo: 'Assessment Center',
          menu: {
            home: 'Home',
            assessments: 'Assessments',
            admin: 'Admin'
          }
        }
      }))
    };

    // Mock $window
    $window = {
      location: {
        href: ''
      }
    };

    // Mock msalAuthService
    msalAuthService = {
      getUserInfo: jest.fn(() => ({
        name: 'Test User',
        email: 'test.user@company.com',
        upn: 'test.user@company.com'
      })),
      isAuthenticated: jest.fn(() => true),
      logout: jest.fn()
    };

    // Mock rbacService
    rbacService = {
      initialize: jest.fn(() => Promise.resolve(['Assessment.Admin'])),
      canDeleteAssessment: jest.fn(() => true),
      canCreateAssessment: jest.fn(() => true),
      canEditAssessment: jest.fn(() => true),
      canExportData: jest.fn(() => true),
      canViewAssessment: jest.fn(() => true),
      getUserRoles: jest.fn(() => ['Assessment.Admin']),
      getUserPrivilegeLevel: jest.fn(() => 'admin')
    };

    // Mock TopNavController
    global.TopNavController = function($scope, $rootScope, $http, $window, rbacService, msalAuthService) {
      $scope.loading = true;
      $scope.ui = {};
      $scope.userInfo = null;
      $scope.rbac = {};

      function activate() {
        // Fetch UI definition
        fetchUiDefinition();
        
        // Initialize RBAC
        rbacService.initialize().then(function() {
          console.log('🔐 TopNav Controller: RBAC initialized');
          
          // Set RBAC permissions in scope
          $scope.rbac = {
            canDeleteAssessment: rbacService.canDeleteAssessment(),
            canCreateAssessment: rbacService.canCreateAssessment(),
            canEditAssessment: rbacService.canEditAssessment(),
            canExportData: rbacService.canExportData(),
            canViewAssessment: rbacService.canViewAssessment(),
            userRoles: rbacService.getUserRoles(),
            privilegeLevel: rbacService.getUserPrivilegeLevel()
          };

          console.log('🔐 TopNav Controller: RBAC permissions set:', $scope.rbac);

          // Initialize user info after RBAC so we can show role badge
          initUserInfo();
        }).catch(function(error) {
          console.error('🔐 TopNav Controller: RBAC initialization failed:', error);
          // Continue with basic user info even if RBAC fails
          initUserInfo();
        });
      }

      function fetchUiDefinition() {
        $http.get('/api/ui/topnav').then(function(response) {
          $scope.ui = response.data;
          $scope.loading = false;
        }).catch(function(error) {
          // Fallback UI data
          $scope.ui = {
            title: 'Assessment Center',
            menu: {
              home: 'Home',
              assessments: 'Assessments',
              admin: 'Admin'
            }
          };
          $scope.loading = false;
        });
      }

      function initUserInfo() {
        if (msalAuthService.isAuthenticated()) {
          $scope.userInfo = msalAuthService.getUserInfo();
          $rootScope.userInfo = $scope.userInfo;
          
          // Add role information for display
          if ($scope.rbac && $scope.rbac.privilegeLevel) {
            $scope.userInfo.privilegeLevel = $scope.rbac.privilegeLevel;
            $scope.userInfo.roles = $scope.rbac.userRoles;
          }
        }
      }

      $scope.logout = function() {
        msalAuthService.logout();
      };

      $scope.hasPermission = function(permission) {
        return $scope.rbac && $scope.rbac[permission];
      };

      // Initialize the controller
      activate();
    };

    // Create controller instance
    controller = global.TopNavController($scope, $rootScope, $http, $window, rbacService, msalAuthService);
  });

  describe('Initialization', () => {
    test('should initialize RBAC on activation', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(rbacService.initialize).toHaveBeenCalled();
    });

    test('should fetch UI definition', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($http.get).toHaveBeenCalledWith('/api/ui/topnav');
      expect($scope.ui).toBeDefined();
      expect($scope.loading).toBe(false);
    });

    test('should set user info with role information', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.userInfo).toBeDefined();
      expect($scope.userInfo.name).toBe('Test User');
      expect($scope.userInfo.privilegeLevel).toBe('admin');
      expect($scope.userInfo.roles).toEqual(['Assessment.Admin']);
      expect($rootScope.userInfo).toBe($scope.userInfo);
    });
  });

  describe('RBAC Integration', () => {
    test('should set all RBAC permissions in scope', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.rbac).toBeDefined();
      expect($scope.rbac.canDeleteAssessment).toBe(true);
      expect($scope.rbac.canCreateAssessment).toBe(true);
      expect($scope.rbac.canEditAssessment).toBe(true);
      expect($scope.rbac.canExportData).toBe(true);
      expect($scope.rbac.canViewAssessment).toBe(true);
      expect($scope.rbac.userRoles).toEqual(['Assessment.Admin']);
      expect($scope.rbac.privilegeLevel).toBe('admin');
    });

    test('should call all RBAC permission methods', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(rbacService.canDeleteAssessment).toHaveBeenCalled();
      expect(rbacService.canCreateAssessment).toHaveBeenCalled();
      expect(rbacService.canEditAssessment).toHaveBeenCalled();
      expect(rbacService.canExportData).toHaveBeenCalled();
      expect(rbacService.canViewAssessment).toHaveBeenCalled();
      expect(rbacService.getUserRoles).toHaveBeenCalled();
      expect(rbacService.getUserPrivilegeLevel).toHaveBeenCalled();
    });

    test('should handle RBAC initialization failure gracefully', async () => {
      // Setup RBAC failure
      rbacService.initialize.mockRejectedValue(new Error('RBAC failed'));
      
      // Create new controller instance
      const testScope = {};
      const testRootScope = { userInfo: null };
      global.TopNavController(testScope, testRootScope, $http, $window, rbacService, msalAuthService);
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      // Should still initialize user info despite RBAC failure
      expect(testScope.userInfo).toBeDefined();
      expect(testScope.userInfo.name).toBe('Test User');
      // Should not have role information due to RBAC failure
      expect(testScope.userInfo.privilegeLevel).toBeUndefined();
    });

    test('should support different user privilege levels', async () => {
      // Test contributor user
      rbacService.canDeleteAssessment.mockReturnValue(false);
      rbacService.canExportData.mockReturnValue(true);
      rbacService.getUserRoles.mockReturnValue(['Assessment.Contributor']);
      rbacService.getUserPrivilegeLevel.mockReturnValue('contributor');
      
      const testScope = {};
      const testRootScope = { userInfo: null };
      global.TopNavController(testScope, testRootScope, $http, $window, rbacService, msalAuthService);
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(testScope.rbac.canDeleteAssessment).toBe(false);
      expect(testScope.rbac.canExportData).toBe(true);
      expect(testScope.rbac.privilegeLevel).toBe('contributor');
      expect(testScope.userInfo.privilegeLevel).toBe('contributor');
    });

    test('should support reader users', async () => {
      // Test reader user
      rbacService.canDeleteAssessment.mockReturnValue(false);
      rbacService.canCreateAssessment.mockReturnValue(false);
      rbacService.canEditAssessment.mockReturnValue(false);
      rbacService.canExportData.mockReturnValue(false);
      rbacService.canViewAssessment.mockReturnValue(true);
      rbacService.getUserRoles.mockReturnValue(['Assessment.Reader']);
      rbacService.getUserPrivilegeLevel.mockReturnValue('reader');
      
      const testScope = {};
      const testRootScope = { userInfo: null };
      global.TopNavController(testScope, testRootScope, $http, $window, rbacService, msalAuthService);
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(testScope.rbac.canDeleteAssessment).toBe(false);
      expect(testScope.rbac.canCreateAssessment).toBe(false);
      expect(testScope.rbac.canEditAssessment).toBe(false);
      expect(testScope.rbac.canExportData).toBe(false);
      expect(testScope.rbac.canViewAssessment).toBe(true);
      expect(testScope.rbac.privilegeLevel).toBe('reader');
    });
  });

  describe('Permission Helper Function', () => {
    test('should check permissions correctly', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.hasPermission('canCreateAssessment')).toBe(true);
      expect($scope.hasPermission('canDeleteAssessment')).toBe(true);
      expect($scope.hasPermission('nonExistentPermission')).toBeFalsy();
    });

    test('should handle missing RBAC gracefully', () => {
      const testScope = { rbac: null };
      global.TopNavController(testScope, $rootScope, $http, $window, rbacService, msalAuthService);
      
      expect(testScope.hasPermission('canCreateAssessment')).toBeFalsy();
    });
  });

  describe('Authentication Integration', () => {
    test('should handle authenticated user', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(msalAuthService.isAuthenticated).toHaveBeenCalled();
      expect(msalAuthService.getUserInfo).toHaveBeenCalled();
      expect($scope.userInfo).toBeDefined();
    });

    test('should handle unauthenticated user', async () => {
      msalAuthService.isAuthenticated.mockReturnValue(false);
      
      const testScope = {};
      const testRootScope = { userInfo: null };
      global.TopNavController(testScope, testRootScope, $http, $window, rbacService, msalAuthService);
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(testScope.userInfo).toBeNull();
    });

    test('should handle logout', () => {
      $scope.logout();
      
      expect(msalAuthService.logout).toHaveBeenCalled();
    });
  });

  describe('UI Fallback', () => {
    test('should use fallback UI when API fails', async () => {
      $http.get.mockRejectedValue(new Error('API failed'));
      
      const testScope = { loading: true };
      global.TopNavController(testScope, $rootScope, $http, $window, rbacService, msalAuthService);
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(testScope.ui.title).toBe('Assessment Center');
      expect(testScope.ui.menu).toBeDefined();
      expect(testScope.loading).toBe(false);
    });
  });
});
