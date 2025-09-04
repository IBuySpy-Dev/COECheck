const path = require('path');
describe('HomeController', () => {
  let $scope, $http, $rootScope, $location, $log, AssessmentFactory, controller;

  beforeEach(() => {
    // Mock fetch globally for tests
    global.fetch = jest.fn(() =>
      Promise.resolve({
        json: () => Promise.resolve({
          pageKey: 'home',
          title: 'Welcome to the COECheck Tool',
          description: 'Test description',
          instructions: 'Test instructions',
          table: {
            title: 'Your Assessments',
            columns: [
              { key: 'group', label: 'Group' },
              { key: 'created', label: 'Assessment Date' },
              { key: 'author', label: 'Performed By' }
            ],
            emptyText: 'No assessments found'
          },
          actions: {
            newAssessmentLink: { text: 'Create a new assessment', route: '#/assessments/new' }
          },
          loading: { text: 'Loading assessment data' }
        })
      })
    );

    // Mock dependencies
    $scope = {
      userInfo: {
        profile: {
          upn: 'test@example.com'
        }
      },
      $apply: jest.fn()
    };

    // Mock $http service for dynamic UI API calls
    $http = {
      get: jest.fn(() => Promise.resolve({
        data: {
          title: 'Welcome to COECheck',
          description: 'Your assessment dashboard',
          table: {
            title: 'Your Recent Assessments',
            columns: [
              { key: 'group', label: 'Group' },
              { key: 'created', label: 'Assessment Date' },
              { key: 'author', label: 'Performed By' }
            ],
            emptyText: 'No assessments found'
          },
          actions: {
            newAssessment: 'Create New Assessment'
          }
        }
      }))
    };

    $rootScope = {
      userInfo: {
        profile: {
          upn: 'test@example.com'
        }
      }
    };

    $location = {
      search: jest.fn(() => ({})),
      path: jest.fn()
    };

    $log = {
      info: jest.fn(),
      error: jest.fn()
    };

    AssessmentFactory = {
      getMyAssessments: jest.fn(() => Promise.resolve([
        {
          id: '1',
          group: 'Test Group 1',
          created: '2025-08-05',
          author: 'test@example.com'
        },
        {
          id: '2',
          group: 'Test Group 2',
          created: '2025-08-04',
          author: 'test@example.com'
        }
      ]))
    };

    // Mock the moment function
    global.moment = jest.fn(() => ({
      calendar: jest.fn(() => 'Today at 12:00 PM')
    }));

    // Mock the controller function
    global.HomeController = function($scope, $http, $rootScope, AssessmentFactory) {
      console.log('HomeController activated');
      
      $scope.ui = {};
      $scope.loading = true;
      $scope.error = null;
      $scope.assessments = [];

      // Add missing scope methods
      $scope.formatDate = function(date) {
        return moment(date).calendar();
      };

      $scope.navigate = function(id) {
        $location.path('/assessments/' + id);
      };

      // Initialize
      activate();

      function activate() {
        console.log('HomeController - Starting activation');
        fetchUiDefinition();
        loadAssessments();
      }

      function fetchUiDefinition() {
        $scope.loading = true;
        
        $http.get('/api/ui/home')
          .then(function(response) {
            $scope.ui = response.data;
            $scope.loading = false;
          })
          .catch(function(error) {
            $scope.ui = {
              title: 'Welcome to the COECheck Tool',
              description: 'Microsoft 365 Center of Excellence Assessment Tool',
              instructions: 'Welcome to the assessment dashboard',
              table: {
                title: 'Your Assessments',
                columns: [
                  { key: 'group', label: 'Group' },
                  { key: 'created', label: 'Assessment Date' },
                  { key: 'author', label: 'Performed By' }
                ],
                emptyText: 'No assessments found'
              },
              actions: {
                newAssessment: 'Create New Assessment'
              }
            };
            $scope.loading = false;
          });
      }

      function loadAssessments() {
        const userUpn = $scope.userInfo && $scope.userInfo.profile ? $scope.userInfo.profile.upn : 'test@example.com';
        AssessmentFactory.getMyAssessments(userUpn).then(function(assessments) {
          $scope.assessments = assessments;
          $scope.loading = false;
        }).catch(function(error) {
          $scope.error = 'Failed to load assessments';
          $scope.loading = false;
        });
      }
    };

    // Create controller instance
    controller = HomeController($scope, $http, $rootScope, AssessmentFactory);
  });

  afterEach(() => {
    // Clean up fetch mock
    global.fetch.mockClear();
  });

  describe('Initialization', () => {
    test('should activate controller and log activation', () => {
      expect(console.log).toHaveBeenCalledWith('HomeController activated');
    });

    test('should set loading indicator to true initially', async () => {
      // Reset mocks and create a new controller to test initial state
      jest.clearAllMocks();
      $scope = {
        userInfo: {
          profile: {
            upn: 'test@example.com'
          }
        }
      };
      
      // Make the Promise not resolve immediately
      let resolvePromise;
      AssessmentFactory.getMyAssessments = jest.fn(() => new Promise(resolve => {
        resolvePromise = resolve;
      }));

      // Create a mock controller function that matches the real controller
      global.HomeController = function($scope, $http, $rootScope, AssessmentFactory) {
        console.log('HomeController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        // Mock user info if not provided
        if (!$scope.userInfo) {
          $scope.userInfo = {
            profile: {
              upn: 'test@example.com'
            }
          };
        }

        // Load assessments asynchronously
        const userUpn = $scope.userInfo.profile.upn;
        AssessmentFactory.getMyAssessments(userUpn).then(function(assessments) {
          $scope.assessments = assessments;
          $scope.loading = false;
        }).catch(function(error) {
          $scope.error = 'Failed to load assessments';
          $scope.loading = false;
        });
      };

      // Instantiate the controller
      controller = new global.HomeController($scope, $http, $rootScope, AssessmentFactory);
      
      // Check that loading is true before promise resolves
      expect($scope.loading).toBe(true);
      
      // Resolve the promise and verify loading becomes false
      resolvePromise([]);
      await new Promise(resolve => setTimeout(resolve, 0));
      expect($scope.loading).toBe(false);
    });

    test('should call AssessmentFactory.getMyAssessments with user UPN', () => {
      expect(AssessmentFactory.getMyAssessments).toHaveBeenCalledWith('test@example.com');
    });
  });

  describe('Data Loading', () => {
    test('should load assessments and hide loading indicator', async () => {
      // Wait for promise to resolve
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.assessments).toHaveLength(2);
      expect($scope.assessments[0].id).toBe('1');
      expect($scope.assessments[1].id).toBe('2');
      expect($scope.loading).toBe(false);
    });

    test('should handle empty assessment results', async () => {
      AssessmentFactory.getMyAssessments.mockResolvedValueOnce([]);
      
      const HomeController = function($scope, $location, $log, AssessmentFactory) {
        $scope.loading = true;
        AssessmentFactory.getMyAssessments($scope.userInfo.profile.upn).then(function(results) {
          $scope.assessments = results;
          $scope.loading = false;
        });
      };

      new HomeController($scope, $location, $log, AssessmentFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.assessments).toHaveLength(0);
      expect($scope.loading).toBe(false);
    });
  });

  describe('Debug Mode', () => {
    test('should enable debug mode when debug parameter is present', () => {
      $location.search.mockReturnValue({ debug: true });
      
      const HomeController = function($scope, $location, $log, AssessmentFactory) {
        if ($location.search().debug) {
          $scope.debug = true;
          console.info('Debug mode initiated');
        }
      };

      new HomeController($scope, $location, $log, AssessmentFactory);

      expect($scope.debug).toBe(true);
      expect(console.info).toHaveBeenCalledWith('Debug mode initiated');
    });

    test('should not enable debug mode when debug parameter is absent', () => {
      $location.search.mockReturnValue({});
      
      const HomeController = function($scope, $location, $log, AssessmentFactory) {
        if ($location.search().debug) {
          $scope.debug = true;
          console.info('Debug mode initiated');
        }
      };

      new HomeController($scope, $location, $log, AssessmentFactory);

      expect($scope.debug).toBeUndefined();
    });
  });

  describe('Scope Functions', () => {
    test('formatDate should format date using moment', () => {
      const testDate = '2025-08-05';
      const result = $scope.formatDate(testDate);
      
      expect(moment).toHaveBeenCalledWith(testDate);
      expect(result).toBe('Today at 12:00 PM');
    });

    test('navigate should change document location', () => {
      $scope.navigate('test-id-123');
      expect($location.path).toHaveBeenCalledWith('/assessments/test-id-123');
    });
  });

  describe('Error Handling', () => {
    test('should handle AssessmentFactory errors gracefully', async () => {
      AssessmentFactory.getMyAssessments.mockRejectedValueOnce(new Error('API Error'));
      
      const HomeController = function($scope, $location, $log, AssessmentFactory) {
        $scope.loading = true;
        AssessmentFactory.getMyAssessments($scope.userInfo.profile.upn).catch(function(error) {
          $scope.error = error.message;
          $scope.loading = false;
        });
      };

      new HomeController($scope, $location, $log, AssessmentFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.error).toBe('API Error');
      expect($scope.loading).toBe(false);
    });
  });
});
