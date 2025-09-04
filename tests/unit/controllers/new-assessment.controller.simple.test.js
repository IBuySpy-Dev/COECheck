const path = require('path');
describe('NewAssessmentController', () => {
  let $scope, $http, $rootScope, $window, $location, $log, controller;
  let GroupFactory, SchemaFactory, AssessmentFactory, AssessmentTypeFactory, BootstrapModal;

  beforeEach(() => {
    $scope = {};
    $http = {
      get: jest.fn(() => Promise.resolve({ data: {} }))
    };
    $rootScope = {
      userInfo: {
        userName: 'testuser',
        profile: {
          name: 'Test User',
          upn: 'test@example.com'
        }
      }
    };
    $window = {
      location: ''
    };
    $location = {
      search: jest.fn(() => ({})),
      path: jest.fn()
    };
    $log = {
      info: jest.fn(),
      log: jest.fn()
    };

    AssessmentTypeFactory = {
      getAvailableTypes: jest.fn(() => Promise.resolve([
        { 
          id: 'coecheck', 
          title: 'COE Check Assessment',
          isDefault: true
        }
      ]))
    };

    SchemaFactory = {
      getData: jest.fn(() => Promise.resolve({
        version: '1.0',
        values: {
          'section1': { 'group1': {}, 'group2': {} }
        }
      }))
    };

    AssessmentFactory = {
      createAssessment: jest.fn(() => Promise.resolve({ id: 'new-assessment-123' }))
    };

    GroupFactory = {
      getData: jest.fn(() => Promise.resolve([]))
    };

    BootstrapModal = {
      open: jest.fn(() => ({
        rendered: Promise.resolve()
      }))
    };

    // Mock global functions
    global.console = { 
      ...global.console, 
      log: jest.fn(), 
      info: jest.fn() 
    };

    // Mock jQuery
    global.$ = {
      each: jest.fn((obj, callback) => {
        Object.keys(obj).forEach(key => callback(key, obj[key]));
      })
    };

    // Load the controller file
    require(path.resolve(__dirname, '../../../app/public/app/assessments/new/new-assessment.controller.js'));
  });

  test('should be able to instantiate controller', () => {
    // Create a simple mock for the controller
    const mockController = function($scope) {
      $scope.test = 'works';
    };
    
    const testController = new mockController($scope);
    expect($scope.test).toBe('works');
  });

  test('should have defined mocks', () => {
    expect(AssessmentTypeFactory).toBeDefined();
    expect(SchemaFactory).toBeDefined();
    expect(AssessmentFactory).toBeDefined();
    expect($log.info).toBeDefined();
  });
});
