describe('NewAssessmentController - Deep Link Assessment Type Selection', () => {
  let $scope, $http, $rootScope, $window, $location, $routeParams, $log, $q, controller;
  let SchemaFactory, AssessmentFactory, AssessmentTypeFactory, BootstrapModal;

  beforeEach(async () => {
  global.fetch = jest.fn((url) => Promise.resolve({ json: () => Promise.resolve({ placeholder: true, url }) }));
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
    $location = { search: jest.fn(() => ({})), path: jest.fn() };
    $routeParams = { assessmentKey: 'coecheck' }; // deep link param
    $log = { info: jest.fn(), log: jest.fn(), error: jest.fn() };

    AssessmentTypeFactory = {
      getAvailableTypes: jest.fn(() => Promise.resolve([
        { id: 'coecheck', title: 'COE Check Assessment', isDefault: true },
        { id: 'azureseskills', title: 'Azure SE Skills' }
      ]))
    };

    SchemaFactory = { getData: jest.fn(() => Promise.resolve({ version: '1.0', values: { section1: { group1: {} } } })) };
    AssessmentFactory = { createAssessment: jest.fn(() => Promise.resolve({ id: 'abc123' })) };
    BootstrapModal = { open: jest.fn(() => ({ rendered: Promise.resolve(), result: { then: jest.fn() } })) };

    // jQuery mock
    global.$ = { each: (obj, cb) => Object.keys(obj).forEach(k => cb(k, obj[k])) };

    // Load controller export (CommonJS export at bottom)
    const Controller = require('../../../app/public/app/assessments/new/new-assessment.controller.js');

    controller = new Controller(
      $scope,
      $http,
      $rootScope,
      $window,
      $location,
      $routeParams,
      $log,
      $q,
      SchemaFactory,
      AssessmentFactory,
      AssessmentTypeFactory,
      BootstrapModal,
      { getScoringConfig: jest.fn(() => Promise.resolve({})), calculateNormalizedAverage: jest.fn(() => 0) }
    );

    // Allow promises to resolve (assessment types fetch + deep link selection)
    await Promise.resolve();
    await Promise.resolve();
  });

  test('auto-selects assessment type when deep link param matches id', () => {
    expect(AssessmentTypeFactory.getAvailableTypes).toHaveBeenCalled();
    expect($scope.newAssessment.assessmentType).toBeDefined();
    expect($scope.newAssessment.assessmentType.id).toBe('coecheck');
    expect($scope.newAssessment.assessmentTypeId).toBe('coecheck');
  });

  test('sets title based on selected type', () => {
    expect($scope.newAssessment.assessmentTitle).toBe('COE Check Assessment');
  });
});
