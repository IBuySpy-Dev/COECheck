describe('NewAssessmentController - URL updates on assessment type switch', () => {
  let $scope, $http, $rootScope, $window, $location, $routeParams, $log, $q;
  let SchemaFactory, AssessmentFactory, AssessmentTypeFactory, BootstrapModal, ScoringService, Controller;

  beforeEach(async () => {
    global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve({}) }));
    $scope = { $apply: jest.fn(), $applyAsync: jest.fn(), $watch: jest.fn(), $on: jest.fn() };
    $http = { get: jest.fn(() => Promise.resolve({ data: { version: '1.0', values: { section1: { group1: {} } } } })) };
    
    // Mock $q service
    $q = {
      all: jest.fn((promises) => {
        return Promise.all(promises.map(p => p.then ? p : Promise.resolve(p)));
      }),
      resolve: jest.fn((value) => Promise.resolve(value)),
      reject: jest.fn((error) => Promise.reject(error))
    };
    $rootScope = { userInfo: { userName: 'tester', profile: { name: 'Tester', upn: 'tester@example.com' } } };
    $window = { location: '' };
    let currentPath = '/assessments/new';
    $location = { search: jest.fn(() => ({})), path: jest.fn(p => { if(p){ currentPath=p; } return currentPath; }) };
    $routeParams = {}; // no initial deep link
    $log = { info: jest.fn(), log: jest.fn(), error: jest.fn() };

    AssessmentTypeFactory = {
      getAvailableTypes: jest.fn(() => Promise.resolve([
        { id: 'coecheck', title: 'COE Check Assessment', slug: 'coecheck' },
        { id: 'azureseskills', title: 'Azure SE Skills', slug: 'azure-se-skills' }
      ]))
    };

    SchemaFactory = { getData: jest.fn(() => Promise.resolve({ version: '1.0', values: { section1: { group1: {} } } })) };
    AssessmentFactory = { createAssessment: jest.fn(() => Promise.resolve({ id: 'abc123' })) };
    BootstrapModal = { open: jest.fn(() => ({ rendered: Promise.resolve(), result: { then: jest.fn() } })) };
    ScoringService = { getScoringConfig: jest.fn(() => Promise.resolve({})), calculateNormalizedAverage: jest.fn(() => 0) };

    Controller = require('../../../app/public/app/assessments/new/new-assessment.controller.js');

    new Controller($scope, $http, $rootScope, $window, $location, $routeParams, $log, $q, SchemaFactory, AssessmentFactory, AssessmentTypeFactory, BootstrapModal, ScoringService);
    await Promise.resolve(); // resolve getAvailableTypes
    await Promise.resolve();
  });

  test('updates URL path when switching to an assessment type', async () => {
    const type = { id: 'azureseskills', title: 'Azure SE Skills', slug: 'azure-se-skills' };
    $scope._switchAssessmentTypeForTest(type);
    expect($location.path).toHaveBeenCalledWith('/assessments/new/azure-se-skills');
  });

  test('falls back to id if no slug present', async () => {
    const type = { id: 'coecheck', title: 'COE Check Assessment' }; // no slug
    $scope._switchAssessmentTypeForTest(type);
    expect($location.path).toHaveBeenCalledWith('/assessments/new/coecheck');
  });
});
