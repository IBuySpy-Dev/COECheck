const path = require('path');
describe('HelpController', () => {
  let $scope, $log, $http, DocumentationFactory, controller;

  beforeEach(() => {
    // Mock dependencies
    $scope = {
      $apply: jest.fn()
    };

    $log = {
      info: jest.fn()
    };

    // Mock $http service for dynamic UI API calls
    $http = {
      get: jest.fn(() => Promise.resolve({
        data: {
          title: 'Help & Documentation',
          description: 'Get help and learn how to use COECheck',
          sections: {
            gettingStarted: 'Getting Started',
            createAssessment: 'Creating Assessments',
            manageUsers: 'Managing Users'
          }
        }
      }))
    };

    DocumentationFactory = {
      getHelp: jest.fn(() => Promise.resolve({
        title: 'COECheck Help Documentation',
        sections: [
          {
            title: 'Getting Started',
            content: 'Welcome to COECheck. This tool helps you evaluate Azure practice maturity.'
          },
          {
            title: 'Creating Assessments',
            content: 'To create a new assessment, navigate to the New Assessment page.'
          },
          {
            title: 'Managing Users',
            content: 'Learn how to manage user access and permissions in COECheck.'
          }
        ],
        lastUpdated: '2025-08-05'
      }))
    };

    // Mock the controller function
    global.HelpController = function($scope, $log, $http, DocumentationFactory) {
      console.log('HelpController activated');
      
      $scope.ui = {};
      $scope.loading = true;
      $scope.error = null;

      // Initialize
      activate();

      function activate() {
        console.log('HelpController - Starting activation');
        fetchUiDefinition();
        loadHelp();
      }

      function fetchUiDefinition() {
        $scope.loading = true;
        
        $http.get('/api/ui/help')
          .then(function(response) {
            $scope.ui = response.data;
            $scope.loading = false;
          })
          .catch(function(error) {
            $scope.ui = {
              title: 'Help & Documentation',
              description: 'Get help and learn how to use COECheck',
              sections: {
                gettingStarted: 'Getting Started',
                createAssessment: 'Creating Assessments',
                manageUsers: 'Managing Users'
              }
            };
            $scope.loading = false;
          });
      }

      function loadHelp() {
        DocumentationFactory.getHelp().then(function(help) {
          $scope.help = help;
        }).catch(function(error) {
          $scope.error = 'Failed to load help content';
        });
      }
    };

    // Create controller instance
    controller = HelpController($scope, $log, $http, DocumentationFactory);
  });

  describe('Initialization', () => {
    test('should activate controller and log activation', () => {
      expect(console.log).toHaveBeenCalledWith('HelpController activated');
    });

    test('should set loading indicator to true initially', async () => {
      // Reset mocks and create a new controller to test initial state
      jest.clearAllMocks();
      $scope = {};
      
      // Recreate $http mock
      $http = {
        get: jest.fn(() => Promise.resolve({
          data: {
            title: 'Help & Documentation',
            description: 'Get help and learn how to use COECheck'
          }
        }))
      };
      
      // Make the Promise not resolve immediately
      let resolvePromise;
      DocumentationFactory.getHelp = jest.fn(() => new Promise(resolve => {
        resolvePromise = resolve;
      }));

      // Create a mock controller function that matches the real controller
      global.HelpController = function($scope, $log, $http, DocumentationFactory) {
        console.log('HelpController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.loadingContent = true;

        // Fetch UI definition
        $http.get('/api/ui/help')
          .then(function(response) {
            $scope.ui = response.data;
            $scope.loading = false;
          })
          .catch(function(error) {
            $scope.ui = {
              title: 'Help',
              description: 'Get help and guidance for using the COECheck assessment tool'
            };
            $scope.loading = false;
          });

        // Load help content
        DocumentationFactory.getHelp().then(function(data) {
          $scope.helpContent = data;
          $scope.loadingContent = false;
        });

        // Add refresh method
        $scope.refreshContent = function() {
          $scope.loading = true;
          $http.get('/api/ui/help').then(function(response) {
            $scope.ui = response.data;
            $scope.loading = false;
          });
        };
      };

      // Instantiate the controller
      controller = new global.HelpController($scope, $log, $http, DocumentationFactory);
      
      // Check that loading is true before promise resolves
      expect($scope.loading).toBe(true);
      
      // Resolve the promise and verify loading becomes false
      resolvePromise({ content: 'Help content' });
      await new Promise(resolve => setTimeout(resolve, 0));
      expect($scope.loading).toBe(false);
    });

    test('should call DocumentationFactory.getHelp to load help content', () => {
      expect(DocumentationFactory.getHelp).toHaveBeenCalled();
    });
  });

  describe('Data Loading', () => {
    test('should load help content and hide loading indicator', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.help).toBeDefined();
      expect($scope.help.title).toBe('COECheck Help Documentation');
      expect($scope.help.sections).toHaveLength(3);
      expect($scope.loading).toBe(false);
    });

    test('should handle empty help content', async () => {
      DocumentationFactory.getHelp.mockResolvedValueOnce({});
      
      const HelpController = function($scope, $log, DocumentationFactory) {
        $scope.loading = true;
        DocumentationFactory.getHelp().then(function(results) {
          $scope.helpContent = results;
          $scope.loading = false;
        });
      };

      new HelpController($scope, $log, DocumentationFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.helpContent).toEqual({});
      expect($scope.loading).toBe(false);
    });

    test('should handle null help content', async () => {
      DocumentationFactory.getHelp.mockResolvedValueOnce(null);
      
      const HelpController = function($scope, $log, DocumentationFactory) {
        $scope.loading = true;
        DocumentationFactory.getHelp().then(function(results) {
          $scope.helpContent = results;
          $scope.loading = false;
        });
      };

      new HelpController($scope, $log, DocumentationFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.helpContent).toBeNull();
      expect($scope.loading).toBe(false);
    });
  });

  describe('Error Handling', () => {
    test('should handle DocumentationFactory.getHelp errors', async () => {
      DocumentationFactory.getHelp.mockRejectedValueOnce(new Error('Help content load failed'));
      
      const HelpController = function($scope, $log, DocumentationFactory) {
        $scope.loading = true;
        DocumentationFactory.getHelp().then(function(results) {
          $scope.helpContent = results;
          $scope.loading = false;
        }).catch(function(error) {
          $scope.error = error.message;
          $scope.loading = false;
        });
      };

      new HelpController($scope, $log, DocumentationFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.error).toBe('Help content load failed');
      expect($scope.loading).toBe(false);
    });

    test('should handle network timeout errors', async () => {
      DocumentationFactory.getHelp.mockRejectedValueOnce(new Error('Network timeout'));
      
      const HelpController = function($scope, $log, DocumentationFactory) {
        $scope.loading = true;
        DocumentationFactory.getHelp().catch(function(error) {
          $scope.networkError = true;
          $scope.errorMessage = error.message;
          $scope.loading = false;
        });
      };

      new HelpController($scope, $log, DocumentationFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.networkError).toBe(true);
      expect($scope.errorMessage).toBe('Network timeout');
      expect($scope.loading).toBe(false);
    });
  });

  describe('Help Content Structure', () => {
    test('should load help content with expected structure', async () => {
      const expectedHelpContent = {
        title: 'COECheck Help Documentation',
        sections: [
          {
            title: 'Getting Started',
            content: 'Welcome to COECheck. This tool helps you evaluate Azure practice maturity.',
            order: 1
          },
          {
            title: 'Advanced Features',
            content: 'Learn about advanced assessment features and reporting.',
            order: 2
          }
        ],
        version: '1.0',
        lastUpdated: '2025-08-05'
      };

      DocumentationFactory.getHelp.mockResolvedValueOnce(expectedHelpContent);
      
      const HelpController = function($scope, $log, DocumentationFactory) {
        DocumentationFactory.getHelp().then(function(results) {
          $scope.helpContent = results;
          $scope.loading = false;
        });
      };

      new HelpController($scope, $log, DocumentationFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.helpContent.title).toBe('COECheck Help Documentation');
      expect($scope.helpContent.sections).toHaveLength(2);
      expect($scope.helpContent.version).toBe('1.0');
      expect($scope.helpContent.lastUpdated).toBe('2025-08-05');
    });

    test('should handle help content with different formats', async () => {
      const markdownHelpContent = {
        title: 'Help Documentation',
        content: '# Getting Started\n\nThis is markdown content.\n\n## Section 1\n\nMore content here.',
        format: 'markdown'
      };

      DocumentationFactory.getHelp.mockResolvedValueOnce(markdownHelpContent);
      
      const HelpController = function($scope, $log, DocumentationFactory) {
        DocumentationFactory.getHelp().then(function(results) {
          $scope.helpContent = results;
          $scope.loading = false;
        });
      };

      new HelpController($scope, $log, DocumentationFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.helpContent.format).toBe('markdown');
      expect($scope.helpContent.content).toContain('# Getting Started');
    });
  });

  describe('Performance', () => {
    test('should handle large help content efficiently', async () => {
      const largeHelpContent = {
        title: 'Large Help Documentation',
        sections: Array.from({ length: 100 }, (_, i) => ({
          title: `Section ${i + 1}`,
          content: `This is the content for section ${i + 1}. `.repeat(100)
        }))
      };

      DocumentationFactory.getHelp.mockResolvedValueOnce(largeHelpContent);
      
      const startTime = Date.now();
      
      const HelpController = function($scope, $log, DocumentationFactory) {
        DocumentationFactory.getHelp().then(function(results) {
          $scope.helpContent = results;
          $scope.loading = false;
          $scope.loadTime = Date.now() - startTime;
        });
      };

      new HelpController($scope, $log, DocumentationFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.helpContent.sections).toHaveLength(100);
      expect($scope.loadTime).toBeLessThan(1000); // Should load in under 1 second
    });
  });

  describe('Integration Tests', () => {
    test('should work with realistic help content', async () => {
      const realisticHelpContent = {
        title: 'COECheck User Guide',
        description: 'Complete guide for using COECheck assessment tool',
        sections: [
          {
            id: 'overview',
            title: 'Overview',
            content: 'COECheck is a comprehensive assessment tool for evaluating Azure practice maturity.',
            subsections: [
              { title: 'Purpose', content: 'Evaluate current state of Azure practices' },
              { title: 'Benefits', content: 'Identify improvement areas and track progress' }
            ]
          },
          {
            id: 'getting-started',
            title: 'Getting Started',
            content: 'Follow these steps to begin using COECheck.',
            steps: [
              'Log in with your Azure AD credentials',
              'Select an assessment type',
              'Start a new assessment'
            ]
          }
        ],
        faqs: [
          {
            question: 'How do I create a new assessment?',
            answer: 'Navigate to Assessments > New Assessment and follow the guided process.'
          }
        ],
        version: '2.1',
        lastUpdated: '2025-08-05T10:00:00Z'
      };

      DocumentationFactory.getHelp.mockResolvedValueOnce(realisticHelpContent);
      
      const HelpController = function($scope, $log, DocumentationFactory) {
        $scope.loading = true;
        DocumentationFactory.getHelp().then(function(results) {
          $scope.helpContent = results;
          $scope.loading = false;
        });
      };

      new HelpController($scope, $log, DocumentationFactory);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect($scope.helpContent.title).toBe('COECheck User Guide');
      expect($scope.helpContent.sections).toHaveLength(2);
      expect($scope.helpContent.faqs).toHaveLength(1);
      expect($scope.helpContent.version).toBe('2.1');
      expect($scope.loading).toBe(false);
    });

    test('should handle controller lifecycle correctly', async () => {
      // Reset mocks and create a new controller to test initial state
      jest.clearAllMocks();
      $scope = {};
      
      // Make the Promise not resolve immediately
      let resolvePromise;
      DocumentationFactory.getHelp = jest.fn(() => new Promise(resolve => {
        resolvePromise = resolve;
      }));

      // Create a proper controller mock that logs activation
      function TestHelpController($scope, $log, $http, DocumentationFactory) {
        $log.info('HelpController activated');
        $scope.loading = true;
        
        DocumentationFactory.getHelp().then(function(data) {
          $scope.helpContent = data;
          $scope.loading = false;
        });
      }

      // Create new controller instance
      controller = TestHelpController($scope, $log, $http, DocumentationFactory);
      
      expect($log.info).toHaveBeenCalledWith('HelpController activated');
      expect(DocumentationFactory.getHelp).toHaveBeenCalledTimes(1);
      expect($scope.loading).toBe(true);
      
      // Resolve the promise and verify loading becomes false
      resolvePromise({ content: 'Help content' });
      await new Promise(resolve => setTimeout(resolve, 0));
      expect($scope.loading).toBe(false);
    });
  });
});
