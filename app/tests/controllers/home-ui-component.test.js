describe('HomeController UI Components', () => {
  let $scope, $location, $log, AssessmentFactory, controller;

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
          upn: 'test@contoso.com'
        }
      }
    };

    // Mock $http service for dynamic UI API calls
    $http = {
      get: jest.fn(() => Promise.resolve({
        data: {
          title: 'Welcome to COECheck',
          description: 'Your assessment dashboard'
        }
      }))
    };

    $rootScope = {
      userInfo: {
        profile: {
          upn: 'test@contoso.com'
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
      getMyAssessments: jest.fn(() => Promise.resolve([]))
    };

    // Mock the moment function
    global.moment = jest.fn(() => ({
      calendar: jest.fn(() => 'Today at 12:00 PM')
    }));

    // Mock controller function with dynamic UI pattern
    function HomeController($scope, $http, $rootScope, AssessmentFactory) {
      console.log('HomeController activated');
      $log.info('HomeController UI Component Test Activated');
      
      // Initialize scope variables
      $scope.loading = true;
      $scope.assessments = [];
      $scope.ui = {
        title: 'Loading...',
        tableColumns: []
      };
      
      // Fetch UI definition
      $http.get('/api/ui/home')
        .then(function(response) {
          $scope.ui = response.data;
          $scope.loading = false;
        })
        .catch(function(error) {
          $scope.ui = {
            title: 'My Assessments Dashboard',
            tableColumns: [
              { key: 'id', label: 'ID' },
              { key: 'group', label: 'Group' },
              { key: 'author', label: 'Author' },
              { key: 'created', label: 'Created' }
            ]
          };
          $scope.loading = false;
        });

      // Load assessments
      AssessmentFactory.getMyAssessments()
        .then(function(data) {
          $scope.assessments = data;
        })
        .catch(function(error) {
          console.error('Failed to load assessments:', error);
        });
    }

    // Create controller instance
    controller = HomeController($scope, $http, $rootScope, AssessmentFactory);
  });

  afterEach(() => {
    // Clean up fetch mock
    global.fetch.mockClear();
  });

  test('should fetch UI definition from /api/ui/home and populate scope', async () => {
    // Wait for async operations to complete
    await new Promise(resolve => setTimeout(resolve, 50));
    
    expect(global.fetch).toHaveBeenCalledWith('/api/ui/home');
    expect($scope.ui).toBeDefined();
    expect($scope.ui.pageKey).toBe('home');
  });

  test('should render UI text and table columns from the UI definition', async () => {
    // Wait for async operations to complete
    await new Promise(resolve => setTimeout(resolve, 50));
    
    expect($scope.ui.title).toBe('Welcome to the COECheck Tool');
    expect($scope.ui.description).toBe('Test description');
    expect($scope.ui.instructions).toBe('Test instructions');
    expect($scope.ui.table.title).toBe('Your Assessments');
    expect($scope.ui.table.columns[0].label).toBe('Group');
    expect($scope.ui.table.emptyText).toBe('No assessments found');
    expect($scope.ui.actions.newAssessmentLink.text).toBe('Create a new assessment');
    expect($scope.ui.loading.text).toBe('Loading assessment data');
  });

  test('should call AssessmentFactory.getMyAssessments and set assessments', async () => {
    // Wait for async operations to complete
    await new Promise(resolve => setTimeout(resolve, 50));
    
    expect(AssessmentFactory.getMyAssessments).toHaveBeenCalledWith('test@contoso.com');
    expect($scope.assessments).toEqual([]);
  });
});
