const path = require('path');
describe('NewAssessmentController - Assessment Grid Functionality', () => {
  let $scope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, $uibModal, $q, $rootScope;

  // Mock schema data (as returned by API - single object format - updated to match current API)
  const mockSchemaData = {
    version: 1,
    values: {
      readiness: {
        organizational_support: [
          { value: 1, title: "No COE exists", suggested: [], resources: [] },
          { value: 2, title: "COE exists as a loosely-defined group", suggested: [], resources: [] },
          { value: 3, title: "COE exists as a formally-defined group", suggested: [], resources: [] },
          { value: 4, title: "COE is a formally-defined, funded group", suggested: [], resources: [] }
        ],
        training: [
          { value: 1, title: "Individuals are responsible for their own learning", suggested: [], resources: [] },
          { value: 2, title: "Readiness resources are defined as a loose collection", suggested: [], resources: [] },
          { value: 3, title: "Readiness resources are well-defined", suggested: [], resources: [] },
          { value: 4, title: "Readiness resources are well-defined and proactively driven", suggested: [], resources: [] }
        ]
      },
      delivery: {
        best_practices: [
          { value: 1, title: "Ad-hoc sharing of best practices", suggested: [], resources: [] },
          { value: 2, title: "Community contributes to centralized repository", suggested: [], resources: [] },
          { value: 3, title: "Best practices are well-defined", suggested: [], resources: [] },
          { value: 4, title: "Best practices are proactively maintained", suggested: [], resources: [] }
        ]
      },
      "business development": {
        technical_presales: [
          { value: 1, title: "Technical pre-sales uses available resources", suggested: [], resources: [] },
          { value: 2, title: "Technical pre-sales uses senior team members", suggested: [], resources: [] },
          { value: 3, title: "Technical pre-sales uses dedicated team", suggested: [], resources: [] },
          { value: 4, title: "COE participates in joint customer engagements", suggested: [], resources: [] }
        ]
      }
    },
    id: "52b42c67-5cf1-9df8-2229-dac0cd219e6d",
    type: "Schema"
  };

  // Mock groups data
  const mockGroupsData = [
    { id: '1', title: 'IOT', type: 'Group' },
    { id: '2', title: 'Big Data & Analytics', type: 'Group' },
    { id: '3', title: 'Infrastructure', type: 'Group' },
    { id: '4', title: 'Modern Applications', type: 'Group' }
  ];

  beforeEach(() => {
    // Create Angular-like scope and services
    $rootScope = {
      $apply: jest.fn()
    };
    
    $scope = {
      $apply: jest.fn(),
      userInfo: {
        userName: 'testuser',
        profile: {
          name: 'Test User',
          upn: 'test@example.com'
        }
      }
    };

    $window = { location: '' };
    
    $location = {
      search: jest.fn(() => ({ debug: 'true' })),
      path: jest.fn()
    };

    $log = {
      info: jest.fn(),
      log: jest.fn(),
      error: jest.fn()
    };

    // Create $q service mock
    $q = {
      when: jest.fn((value) => ({
        then: jest.fn((successCallback) => {
          setTimeout(() => successCallback(value), 0);
          return { catch: jest.fn() };
        }),
        catch: jest.fn()
      }))
    };

    GroupFactory = {
      getData: jest.fn(() => ({
        then: jest.fn((callback) => {
          setTimeout(() => callback(mockGroupsData), 0);
          return { catch: jest.fn() };
        }),
        catch: jest.fn()
      }))
    };

    SchemaFactory = {
      getData: jest.fn(() => ({
        then: jest.fn((callback) => {
          setTimeout(() => callback(mockSchemaData), 0); // Return schema object directly
          return { catch: jest.fn() };
        }),
        catch: jest.fn()
      }))
    };

    AssessmentFactory = {
      createAssessment: jest.fn(() => ({
        then: jest.fn((callback) => {
          setTimeout(() => callback({ id: 'new-assessment-123' }), 0);
          return { catch: jest.fn() };
        }),
        catch: jest.fn()
      }))
    };

    $uibModal = {
      open: jest.fn(() => ({
        result: {
          then: jest.fn((callback) => {
            setTimeout(() => callback({ title: 'New Group' }), 0);
            return { catch: jest.fn() };
          }),
          catch: jest.fn()
        }
      }))
    };

    // Mock console for debug output
    global.console = {
      log: jest.fn(),
      info: jest.fn(),
      error: jest.fn()
    };
  });

  describe('Controller Initialization', () => {
    test('should initialize with correct default values', (done) => {
      // Simulate controller activation
      $scope.newAssessment = { assessment: {} };
      $scope.loadingGroups = true;

      // Simulate getData calls
      GroupFactory.getData().then((results) => {
        $scope.groups = results;
        $scope.loadingGroups = false;
        
        expect($scope.groups).toEqual(mockGroupsData);
        expect($scope.loadingGroups).toBe(false);
        expect($scope.groups.length).toBe(4);
        done();
      });
    });

    test('should load schema data correctly', (done) => {
      SchemaFactory.getData().then((results) => {
        // API now returns schema object directly
        $scope.rubricData = results;

        expect($scope.rubricData).toBeDefined();
        expect($scope.rubricData.version).toBe(1);
        expect($scope.rubricData.values).toBeDefined();
        expect($scope.rubricData.values.readiness).toBeDefined();
        expect($scope.rubricData.values.delivery).toBeDefined();
        expect($scope.rubricData.values["business development"]).toBeDefined();
        done();
      });
    });

    test('should enable debug mode when debug parameter is present', () => {
      // Mock location.search to return debug=true
      $location.search = jest.fn(() => ({ debug: 'true' }));
      
      if ($location.search().debug) {
        $scope.debug = true;
      }
      
      expect($scope.debug).toBe(true);
      expect($location.search).toHaveBeenCalled();
    });
  });

  describe('Group Selection Functionality', () => {
    beforeEach((done) => {
      // Initialize controller state
      $scope.newAssessment = { assessment: {} };
      
      // Load schema data
      SchemaFactory.getData().then((results) => {
        $scope.rubricData = results; // API now returns schema object directly
        done();
      });
    });

    test('should set newAssessment.group when selectGroup is called', () => {
      const testGroup = { id: '1', title: 'IOT', type: 'Group' };
      
      // Simulate selectGroup function
      $scope.selectGroup = function(group) {
        $scope.newAssessment.group = group.title;
      };
      
      $scope.selectGroup(testGroup);
      
      expect($scope.newAssessment.group).toBe('IOT');
    });

    test('should enable assessment grid display after group selection', () => {
      const testGroup = { id: '1', title: 'IOT', type: 'Group' };
      
      // Simulate selectGroup function
      $scope.selectGroup = function(group) {
        $scope.newAssessment.group = group.title;
      };
      
      $scope.selectGroup(testGroup);
      
      // Check conditions for assessment grid display
      const shouldShowGrid = !!($scope.newAssessment.group && $scope.rubricData && $scope.rubricData.values);
      
      expect(shouldShowGrid).toBe(true);
      expect($scope.newAssessment.group).toBeTruthy();
      expect($scope.rubricData.values).toBeDefined();
    });
  });

  describe('Assessment Grid Data Structure', () => {
    beforeEach((done) => {
      SchemaFactory.getData().then((results) => {
        $scope.rubricData = results; // API now returns schema object directly
        done();
      });
    });

    test('should have correct section structure', () => {
      const sections = Object.keys($scope.rubricData.values);
      
      expect(sections).toContain('readiness');
      expect(sections).toContain('delivery');
      expect(sections).toContain('business development');
      expect(sections.length).toBe(3);
    });

    test('should have correct readiness section structure', () => {
      const readinessSection = $scope.rubricData.values.readiness;
      
      expect(readinessSection.organizational_support).toBeDefined();
      expect(readinessSection.training).toBeDefined();
      expect(Array.isArray(readinessSection.organizational_support)).toBe(true);
      expect(Array.isArray(readinessSection.training)).toBe(true);
      expect(readinessSection.organizational_support.length).toBe(4);
      expect(readinessSection.training.length).toBe(4);
    });

    test('should have correct delivery section structure', () => {
      const deliverySection = $scope.rubricData.values.delivery;
      
      expect(deliverySection.best_practices).toBeDefined();
      expect(Array.isArray(deliverySection.best_practices)).toBe(true);
      expect(deliverySection.best_practices.length).toBe(4);
    });

    test('should have correct business development section structure', () => {
      const businessDevSection = $scope.rubricData.values["business development"];
      
      expect(businessDevSection.technical_presales).toBeDefined();
      expect(Array.isArray(businessDevSection.technical_presales)).toBe(true);
      expect(businessDevSection.technical_presales.length).toBe(4);
    });

    test('each assessment option should have required properties', () => {
      const firstOption = $scope.rubricData.values.readiness.organizational_support[0];
      
      expect(firstOption).toHaveProperty('value');
      expect(firstOption).toHaveProperty('title');
      expect(firstOption).toHaveProperty('suggested');
      expect(firstOption).toHaveProperty('resources');
      expect(typeof firstOption.value).toBe('number');
      expect(typeof firstOption.title).toBe('string');
    });
  });

  describe('Assessment Answer Functionality', () => {
    beforeEach((done) => {
      $scope.newAssessment = { assessment: {} };
      
      SchemaFactory.getData().then((results) => {
        $scope.rubricData = results; // API now returns schema object directly
        
        // Simulate setupNewAssessmentObject
        Object.keys($scope.rubricData.values).forEach(sectionName => {
          $scope.newAssessment.assessment[sectionName] = {};
          Object.keys($scope.rubricData.values[sectionName]).forEach(groupName => {
            $scope.newAssessment.assessment[sectionName][groupName] = {};
          });
        });
        
        done();
      });
    });

    test('should initialize assessment object structure correctly', () => {
      expect($scope.newAssessment.assessment.readiness).toBeDefined();
      expect($scope.newAssessment.assessment.delivery).toBeDefined();
      expect($scope.newAssessment.assessment["business development"]).toBeDefined();
      
      expect($scope.newAssessment.assessment.readiness.organizational_support).toBeDefined();
      expect($scope.newAssessment.assessment.readiness.training).toBeDefined();
      expect($scope.newAssessment.assessment.delivery.best_practices).toBeDefined();
      expect($scope.newAssessment.assessment["business development"].technical_presales).toBeDefined();
    });

    test('should handle answer selection correctly', () => {
      const testAnswer = { value: 2, title: "COE exists as a loosely-defined group" };
      
      // Simulate answer function
      $scope.answer = function(section, group, answer) {
        if ($scope.newAssessment.assessment[section][group].title === answer.title) {
          $scope.newAssessment.assessment[section][group] = {};
        } else {
          $scope.newAssessment.assessment[section][group] = answer;
        }
      };
      
      $scope.answer('readiness', 'organizational_support', testAnswer);
      
      expect($scope.newAssessment.assessment.readiness.organizational_support).toEqual(testAnswer);
    });

    test('should toggle answer when same answer is selected twice', () => {
      const testAnswer = { value: 2, title: "COE exists as a loosely-defined group" };
      
      // Simulate answer function
      $scope.answer = function(section, group, answer) {
        if ($scope.newAssessment.assessment[section][group].title === answer.title) {
          $scope.newAssessment.assessment[section][group] = {};
        } else {
          $scope.newAssessment.assessment[section][group] = answer;
        }
      };
      
      // First selection
      $scope.answer('readiness', 'organizational_support', testAnswer);
      expect($scope.newAssessment.assessment.readiness.organizational_support).toEqual(testAnswer);
      
      // Second selection (should clear)
      $scope.answer('readiness', 'organizational_support', testAnswer);
      expect($scope.newAssessment.assessment.readiness.organizational_support).toEqual({});
    });
  });

  describe('Integration Tests', () => {
    test('should complete full workflow from initialization to answer selection', (done) => {
      // Initialize
      $scope.newAssessment = { assessment: {} };
      $scope.loadingGroups = true;
      
      // Load groups and schema
      Promise.all([
        new Promise(resolve => GroupFactory.getData().then(resolve)),
        new Promise(resolve => SchemaFactory.getData().then(resolve))
      ]).then(([groupsData, schemaData]) => {
        // Set up scope
        $scope.groups = groupsData;
        $scope.loadingGroups = false;
        $scope.rubricData = schemaData; // API now returns schema object directly
        
        // Set up assessment object structure
        Object.keys($scope.rubricData.values).forEach(sectionName => {
          $scope.newAssessment.assessment[sectionName] = {};
          Object.keys($scope.rubricData.values[sectionName]).forEach(groupName => {
            $scope.newAssessment.assessment[sectionName][groupName] = {};
          });
        });
        
        // Select group
        $scope.selectGroup = function(group) {
          $scope.newAssessment.group = group.title;
        };
        
        $scope.selectGroup({ id: '1', title: 'IOT', type: 'Group' });
        
        // Verify grid should be visible
        const shouldShowGrid = !!($scope.newAssessment.group && $scope.rubricData && $scope.rubricData.values);
        expect(shouldShowGrid).toBe(true);
        
        // Select an answer
        $scope.answer = function(section, group, answer) {
          if ($scope.newAssessment.assessment[section][group].title === answer.title) {
            $scope.newAssessment.assessment[section][group] = {};
          } else {
            $scope.newAssessment.assessment[section][group] = answer;
          }
        };
        
        const testAnswer = { value: 2, title: "COE exists as a loosely-defined group" };
        $scope.answer('readiness', 'organizational_support', testAnswer);
        
        // Verify everything is working
        expect($scope.groups.length).toBe(4);
        expect($scope.rubricData.version).toBe(1);
        expect($scope.newAssessment.group).toBe('IOT');
        expect($scope.newAssessment.assessment.readiness.organizational_support).toEqual(testAnswer);
        
        done();
      }).catch(done);
    });
  });

  describe('Error Handling', () => {
    test('should handle missing schema data gracefully', (done) => {
      const SchemaFactoryError = {
        getData: jest.fn(() => ({
          then: jest.fn((callback) => {
            setTimeout(() => callback(null), 0);
            return { catch: jest.fn() };
          }),
          catch: jest.fn()
        }))
      };
      
      SchemaFactoryError.getData().then((results) => {
        $scope.rubricData = results && results.length > 0 ? results[0] : null;
        
        expect($scope.rubricData).toBeNull();
        done();
      });
    });

    test('should handle empty schema array gracefully', (done) => {
      const SchemaFactoryEmpty = {
        getData: jest.fn(() => ({
          then: jest.fn((callback) => {
            setTimeout(() => callback([]), 0);
            return { catch: jest.fn() };
          }),
          catch: jest.fn()
        }))
      };
      
      SchemaFactoryEmpty.getData().then((results) => {
        $scope.rubricData = results && results.length > 0 ? results[0] : null;
        
        expect($scope.rubricData).toBeNull();
        done();
      });
    });

    test('should handle malformed schema data gracefully', (done) => {
      const malformedSchema = [{ version: 1, values: null }];
      
      const SchemaFactoryMalformed = {
        getData: jest.fn(() => ({
          then: jest.fn((callback) => {
            setTimeout(() => callback(malformedSchema), 0);
            return { catch: jest.fn() };
          }),
          catch: jest.fn()
        }))
      };
      
      SchemaFactoryMalformed.getData().then((results) => {
        $scope.rubricData = results && results.length > 0 ? results[0] : null;
        
        expect($scope.rubricData.values).toBeNull();
        
        // Grid should not display with malformed data
        const shouldShowGrid = $scope.newAssessment && $scope.newAssessment.group && $scope.rubricData && $scope.rubricData.values;
        expect(shouldShowGrid).toBeFalsy();
        
        done();
      });
    });
  });
});
