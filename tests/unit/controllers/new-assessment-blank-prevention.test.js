/**
 * Test for Blank Assessment Prevention
 * Validates that assessments cannot be submitted without any selections
 */

describe('NewAssessmentController - Blank Assessment Prevention', () => {
  let $scope, $http, $rootScope, $window, $location, $routeParams, $log, $q, AssessmentTypeFactory, SchemaFactory, AssessmentFactory, BootstrapModal, ScoringService, controller;

  beforeEach(() => {
    // Mock global fetch for UI API calls
    global.fetch = jest.fn(() =>
      Promise.resolve({
        json: () => Promise.resolve({
          title: 'Test',
          messages: { alerts: { info: { coming_soon: 'Coming Soon' } } }
        })
      })
    );

    // Mock dependencies
    $scope = {
      userInfo: {
        userName: 'testuser',
        profile: {
          name: 'Test User',
          upn: 'test@example.com'
        }
      },
      $watch: jest.fn(),
      $apply: jest.fn(),
      $applyAsync: jest.fn(),
      $on: jest.fn(),
      $$phase: false
    };

    // Mock $http service for dynamic UI API calls
    $http = {
      get: jest.fn(() => Promise.resolve({
        data: {
          title: 'New Assessment',
          description: 'Create a new assessment',
          navigation: {
            backText: 'Back',
            submitText: 'Submit Assessment'
          },
          submit: {
            title: 'Submit Assessment',
            description: 'Review and submit your assessment'
          }
        }
      }))
    };

    // Mock $q service
    $q = {
      all: jest.fn((promises) => {
        // Return a promise that resolves with the data from all promises
        return Promise.all(promises.map(p => p.then ? p : Promise.resolve(p)));
      }),
      resolve: jest.fn((value) => Promise.resolve(value)),
      reject: jest.fn((error) => Promise.reject(error))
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
      path: jest.fn(),
      search: jest.fn(() => ({}))
    };

  $routeParams = {}; // no deep link for these tests

  $log = {
      info: jest.fn(),
      log: jest.fn(),
      error: jest.fn()
    };

    // Mock assessment type factory
    AssessmentTypeFactory = {
      getAvailableTypes: jest.fn(() => Promise.resolve([
        {
          id: 'coe',
          title: 'COE Assessment',
          isDefault: true,
          sections: [
            { title: 'Section 1', description: 'Test section' }
          ]
        }
      ]))
    };

    // Mock schema factory
    SchemaFactory = {
      getData: jest.fn(() => Promise.resolve({
        version: 2,
        values: {
          section1: {
            group1: [
              { title: 'Option 1', value: 1 },
              { title: 'Option 2', value: 2 }
            ]
          }
        }
      }))
    };

    // Mock assessment factory
    AssessmentFactory = {
      createAssessment: jest.fn(() => Promise.resolve({ id: 'test-assessment-123' }))
    };

    // Mock bootstrap modal
    BootstrapModal = {
      open: jest.fn(() => ({
        result: Promise.resolve()
      }))
    };

    // Mock scoring service
    ScoringService = {
      getScoringConfig: jest.fn(() => Promise.resolve({ normalizeToFour: false })),
      calculateNormalizedAverage: jest.fn((values) => values.reduce((a, b) => a + b, 0) / values.length)
    };

    // Import and instantiate the controller
    const NewAssessmentController = require('../../../app/public/app/assessments/new/new-assessment.controller.js');
    controller = new NewAssessmentController(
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
      ScoringService
    );

    // Set up initial state after controller activation
    $scope.newAssessment = {
      assessmentType: {
        id: 'coe',
        title: 'COE Assessment'
      },
      assessment: {}
    };
  });

  describe('Blank Assessment Validation', () => {
    test('should prevent submission when no selections are made', () => {
      // Ensure assessment is empty
      $scope.newAssessment.assessment = {};
      
      // Attempt to submit
      $scope.submitAssessment();
      
      // Should not call the factory
      expect(AssessmentFactory.createAssessment).not.toHaveBeenCalled();
      
      // Should set error message
      expect($scope.submissionError).toBe('Please complete at least one section before submitting the assessment.');
      
      // Should not redirect
      expect($location.path).not.toHaveBeenCalled();
    });

    test('should prevent submission when assessment has only empty objects', () => {
      // Set up assessment with empty objects (common after cleanup)
      $scope.newAssessment.assessment = {
        section1: {},
        section2: {}
      };
      
      // Attempt to submit
      $scope.submitAssessment();
      
      // Should not call the factory
      expect(AssessmentFactory.createAssessment).not.toHaveBeenCalled();
      
      // Should set error message
      expect($scope.submissionError).toBe('Please complete at least one section before submitting the assessment.');
    });

    test('should prevent submission when complex structure has no meaningful content', () => {
      // Set up complex structure with empty groups (COE style)
      $scope.newAssessment.assessment = {
        section1: {
          group1: {},
          group2: {}
        },
        section2: {
          group1: {}
        }
      };
      
      // Attempt to submit
      $scope.submitAssessment();
      
      // Should not call the factory
      expect(AssessmentFactory.createAssessment).not.toHaveBeenCalled();
      
      // Should set error message
      expect($scope.submissionError).toBe('Please complete at least one section before submitting the assessment.');
    });

  test('should allow submission when valid selections exist (simple structure)', async () => {
      // Set up assessment with valid simple selection (GitHub Skills style)
      $scope.newAssessment.assessment = {
        section1: {
          value: 2,
          description: 'Some selection'
        }
      };
      
  // Attempt to submit and await async work
  await $scope.submitAssessment();
      
      // Should call the factory
      expect(AssessmentFactory.createAssessment).toHaveBeenCalledWith($scope.newAssessment);
      
      // Should not set error message
  expect($scope.submissionError).toBeNull();
    });

  test('should allow submission when valid selections exist (complex structure)', async () => {
      // Set up assessment with valid complex selection (COE style)
      $scope.newAssessment.assessment = {
        section1: {
          group1: {
            title: 'Option 1',
            value: 2
          }
        }
      };
      
  // Attempt to submit and await async work
  await $scope.submitAssessment();
      
      // Should call the factory
      expect(AssessmentFactory.createAssessment).toHaveBeenCalledWith($scope.newAssessment);
      
      // Should not set error message
  expect($scope.submissionError).toBeNull();
    });

  test('should clear previous error when valid submission is made', async () => {
      // Set initial error
      $scope.submissionError = 'Previous error';
      
      // Set up valid assessment
      $scope.newAssessment.assessment = {
        section1: {
          value: 2,
          description: 'Valid selection'
        }
      };
      
  // Submit and await
  await $scope.submitAssessment();
      
      // Error should be cleared
  expect($scope.submissionError).toBeNull();
    });

    test('should handle submission errors gracefully', async () => {
      // Set up valid assessment
      $scope.newAssessment.assessment = {
        section1: { value: 2, description: 'Valid selection' }
      };
      
      // Mock factory to reject
      const error = new Error('Network error');
      AssessmentFactory.createAssessment.mockRejectedValueOnce(error);
      
      // Submit and wait for async completion
      try {
        await $scope.submitAssessment();
      } catch (e) {
        // Expected to fail, but we want to check the error handling
      }
      
      // Give time for promise resolution
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Should set error message
      expect($scope.submissionError).toBe('Failed to submit assessment. Please try again.');
      expect($log.error).toHaveBeenCalledWith('Failed to submit assessment:', error);
    });
  });

  describe('hasUserMadeSelections function', () => {
    test('should return false for empty assessment', () => {
      $scope.newAssessment.assessment = {};
      expect($scope.hasUserMadeSelections()).toBe(false);
    });

    test('should return false for null assessment', () => {
      $scope.newAssessment.assessment = null;
      expect($scope.hasUserMadeSelections()).toBe(false);
    });

    test('should return false for assessment with only empty objects', () => {
      $scope.newAssessment.assessment = {
        section1: {},
        section2: { group1: {} }
      };
      expect($scope.hasUserMadeSelections()).toBe(false);
    });

    test('should return true for simple structure with value', () => {
      $scope.newAssessment.assessment = {
        section1: { value: 2 }
      };
      expect($scope.hasUserMadeSelections()).toBe(true);
    });

    test('should return true for complex structure with meaningful content', () => {
      $scope.newAssessment.assessment = {
        section1: {
          group1: { title: 'Option 1', value: 2 }
        }
      };
      expect($scope.hasUserMadeSelections()).toBe(true);
    });
  });
});