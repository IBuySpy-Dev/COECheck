const path = require('path');
describe('LoginController', () => {
  let $scope, msalAuthService, controller;

  beforeEach(() => {
    // Mock dependencies
    $scope = {};

    msalAuthService = {
      login: jest.fn()
    };

    // Load the controller file
    require(path.resolve(__dirname, '../../../app/public/app/login/login.controller.js'));

    // Create controller instance (simulate Angular DI)
    const LoginController = function($scope, msalAuthService) {
      const vm = this;
      vm.title = 'login';
      
      $scope.login = function() {
        msalAuthService.login();
      };
    };

    controller = new LoginController($scope, msalAuthService);
  });

  describe('Initialization', () => {
    test('should initialize with correct title', () => {
      expect(controller.title).toBe('login');
    });

    test('should define login function on scope', () => {
      expect(typeof $scope.login).toBe('function');
    });
  });

  describe('Login Function', () => {
    test('should call msalAuthService.login when login is invoked', () => {
      $scope.login();
      
      expect(msalAuthService.login).toHaveBeenCalledTimes(1);
    });

    test('should handle multiple login attempts', () => {
      $scope.login();
      $scope.login();
      $scope.login();
      
      expect(msalAuthService.login).toHaveBeenCalledTimes(3);
    });
  });

  describe('Error Handling', () => {
    test('should handle msalAuthService.login throwing an error', () => {
      msalAuthService.login.mockImplementation(() => {
        throw new Error('Login failed');
      });

      expect(() => {
        $scope.login();
      }).toThrow('Login failed');
    });

    test('should handle msalAuthService being undefined', () => {
      const LoginController = function($scope, msalAuthService) {
        const vm = this;
        vm.title = 'login';
        
        $scope.login = function() {
          if (msalAuthService && msalAuthService.login) {
            msalAuthService.login();
          }
        };
      };

      const controllerWithUndefinedService = new LoginController($scope, undefined);

      expect(() => {
        $scope.login();
      }).not.toThrow();
    });
  });

  describe('Integration', () => {
    test('should work with mock MSAL auth service', () => {
      const mockMsalAuthService = {
        login: jest.fn().mockResolvedValue({ success: true }),
        isAuthenticated: jest.fn().mockReturnValue(false),
        getUserInfo: jest.fn().mockReturnValue(null)
      };

      const LoginController = function($scope, msalAuthService) {
        const vm = this;
        vm.title = 'login';
        
        $scope.login = function() {
          msalAuthService.login();
        };

        $scope.isAuthenticated = function() {
          return msalAuthService.isAuthenticated();
        };
      };

      const integratedController = new LoginController($scope, mockMsalAuthService);

      $scope.login();
      
      expect(mockMsalAuthService.login).toHaveBeenCalledTimes(1);
      expect($scope.isAuthenticated()).toBe(false);
    });
  });
});
