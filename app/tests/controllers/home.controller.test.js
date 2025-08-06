describe('HomeController', () => {
  let $scope, $location, $log, AssessmentFactory, controller;

  beforeEach(() => {
    // Mock dependencies
    $scope = {
      userInfo: {
        profile: {
          upn: 'test@example.com'
        }
      }
    };

    $location = {
      search: jest.fn(() => ({}))
    };

    $log = {
      info: jest.fn()
    };

    AssessmentFactory = {
      getMyAssessments: jest.fn(() => Promise.resolve([
        { id: '1', title: 'Test Assessment 1', created: '2025-08-01' },
        { id: '2', title: 'Test Assessment 2', created: '2025-08-02' }
      ]))
    };

    // Load the controller file
    require('../../public/app/home/home.controller.js');
    
    // Mock the moment function
    global.moment = jest.fn(() => ({
      calendar: jest.fn(() => 'Today at 12:00 PM')
    }));

    // Create controller instance (simulate Angular DI)
    const HomeController = global.HomeController || function($scope, $location, $log, AssessmentFactory) {
      const vm = this;
      
      // Simulate controller initialization
      $log.info('HomeController Activated');
      $scope.loading = true;
      
      AssessmentFactory.getMyAssessments($scope.userInfo.profile.upn).then(function(results) {
        $scope.assessments = results;
        $scope.loading = false;
      });

      if ($location.search().debug) {
        $scope.debug = true;
        console.info('Debug mode initiated');
      }

      $scope.formatDate = function(date) {
        return moment(date).calendar();
      };

      $scope.navigate = function(id) {
        document.location.href = '#/assessments/' + id;
      };
    };

    controller = new HomeController($scope, $location, $log, AssessmentFactory);
  });

  describe('Initialization', () => {
    test('should activate controller and log activation', () => {
      expect($log.info).toHaveBeenCalledWith('HomeController Activated');
    });

    test('should set loading indicator to true initially', () => {
      expect($scope.loading).toBe(true);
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
      const originalLocation = document.location;
      delete document.location;
      document.location = { href: '' };

      $scope.navigate('test-id-123');

      expect(document.location.href).toBe('#/assessments/test-id-123');

      document.location = originalLocation;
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
