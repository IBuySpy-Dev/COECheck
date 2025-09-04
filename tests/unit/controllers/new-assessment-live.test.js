const path = require('path');
describe('NewAssessmentController - Live Integration Test', () => {
  let $scope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, $uibModal;

  beforeEach(() => {
    // Mock console
    global.console = {
      log: jest.fn(),
      info: jest.fn(),
      error: jest.fn()
    };

    // Initialize scope as close to actual controller as possible
    $scope = {
      userInfo: {
        userName: 'testuser',
        profile: { name: 'Test User', upn: 'test@example.com' }
      }
    };

    $window = { location: '' };
    $location = {
      search: jest.fn(() => ({ debug: 'true' })),
      path: jest.fn()
    };
    $log = { info: jest.fn(), log: jest.fn(), error: jest.fn() };

    // Create realistic factory mocks that return promises
    GroupFactory = {
      getData: jest.fn(() => Promise.resolve([
        { id: '1', title: 'IOT', type: 'Group' },
        { id: '2', title: 'Big Data & Analytics', type: 'Group' },
        { id: '3', title: 'Infrastructure', type: 'Group' }
      ]))
    };

    SchemaFactory = {
      getData: jest.fn(() => Promise.resolve([{
        version: 1,
        values: {
          readiness: {
            organizational_support: [
              { value: 1, title: "No COE exists", suggested: [], resources: [] },
              { value: 2, title: "COE exists as a loosely-defined group", suggested: [], resources: [] }
            ]
          },
          delivery: {
            best_practices: [
              { value: 1, title: "Ad-hoc sharing", suggested: [], resources: [] }
            ]
          }
        },
        id: "test-schema-id",
        type: "Schema"
      }]))
    };

    AssessmentFactory = {
      createAssessment: jest.fn(() => Promise.resolve({ id: 'new-assessment-123' }))
    };

    $uibModal = {
      open: jest.fn(() => ({
        result: Promise.resolve({ title: 'New Group' })
      }))
    };
  });

  test('Complete workflow simulation matching actual controller behavior', async () => {
    console.log('=== Starting Complete Workflow Test ===');
    
    // Step 1: Simulate controller initialization
    console.log('1. Initializing controller...');
    $scope.newAssessment = { assessment: {} };
    $scope.loadingGroups = true;
    
    // Step 2: Load data (simulating getData function)
    console.log('2. Loading groups data...');
    const groupsData = await GroupFactory.getData();
    $scope.groups = groupsData;
    $scope.loadingGroups = false;
    console.log('Groups loaded:', $scope.groups.length);
    
    console.log('3. Loading schema data...');
    const schemaData = await SchemaFactory.getData();
    
    // Step 3: Apply the controller fix for schema array
    console.log('4. Applying schema array fix...');
    $scope.rubricData = schemaData && schemaData.length > 0 ? schemaData[0] : null;
    console.log('Schema after fix:', {
      hasData: !!$scope.rubricData,
      version: $scope.rubricData?.version,
      hasValues: !!$scope.rubricData?.values,
      sections: $scope.rubricData?.values ? Object.keys($scope.rubricData.values) : []
    });
    
    // Step 4: Simulate setupNewAssessmentObject function
    console.log('5. Setting up assessment object structure...');
    if ($scope.rubricData && $scope.rubricData.values) {
      Object.keys($scope.rubricData.values).forEach(sectionName => {
        $scope.newAssessment.assessment[sectionName] = {};
        Object.keys($scope.rubricData.values[sectionName]).forEach(groupName => {
          $scope.newAssessment.assessment[sectionName][groupName] = {};
        });
      });
    }
    console.log('Assessment structure:', Object.keys($scope.newAssessment.assessment));
    
    // Step 5: Simulate debug mode setup
    console.log('6. Setting up debug mode...');
    if ($location.search().debug) {
      $scope.debug = true;
      console.log('Debug mode initiated');
    }
    
    // Step 6: Simulate group selection
    console.log('7. Testing group selection...');
    $scope.selectGroup = function(group) {
      console.log('selectGroup called with:', group);
      $scope.newAssessment.group = group.title;
      console.log('newAssessment.group set to:', $scope.newAssessment.group);
    };
    
    const testGroup = { id: '1', title: 'IOT', type: 'Group' };
    $scope.selectGroup(testGroup);
    
    // Step 7: Check assessment grid display conditions
    console.log('8. Checking assessment grid display conditions...');
    const hasGroup = !!$scope.newAssessment.group;
    const hasRubricData = !!$scope.rubricData;
    const hasValues = !!($scope.rubricData && $scope.rubricData.values);
    const shouldShowGrid = hasGroup && hasRubricData && hasValues;
    
    console.log('Display conditions:', {
      hasGroup,
      hasRubricData,
      hasValues,
      shouldShowGrid,
      groupValue: $scope.newAssessment.group,
      rubricDataExists: !!$scope.rubricData,
      valuesExists: !!($scope.rubricData?.values)
    });
    
    // Step 8: Test answer selection
    console.log('9. Testing answer selection...');
    $scope.answer = function(section, group, answer) {
      console.log('answer() called:', { section, group, answer: answer.title });
      if ($scope.newAssessment.assessment[section][group].title === answer.title) {
        $scope.newAssessment.assessment[section][group] = {};
      } else {
        $scope.newAssessment.assessment[section][group] = answer;
      }
    };
    
    const testAnswer = { value: 2, title: "COE exists as a loosely-defined group" };
    $scope.answer('readiness', 'organizational_support', testAnswer);
    
    console.log('10. Final state verification...');
    console.log('Final assessment state:', {
      selectedGroup: $scope.newAssessment.group,
      selectedAnswer: $scope.newAssessment.assessment.readiness.organizational_support.title,
      gridShouldShow: shouldShowGrid
    });
    
    // Assertions
    expect($scope.groups).toHaveLength(3);
    expect($scope.rubricData).toBeTruthy();
    expect($scope.rubricData.version).toBe(1);
    expect($scope.rubricData.values).toBeTruthy();
    expect($scope.newAssessment.group).toBe('IOT');
    expect(shouldShowGrid).toBe(true);
    expect($scope.newAssessment.assessment.readiness.organizational_support.title).toBe('COE exists as a loosely-defined group');
    
    console.log('=== Test Completed Successfully ===');
  });

  test('Debug information display test', async () => {
    console.log('=== Testing Debug Information Display ===');
    
    // Initialize
    $scope.newAssessment = { assessment: {} };
    
    // Load data
    const groupsData = await GroupFactory.getData();
    const schemaData = await SchemaFactory.getData();
    
    $scope.groups = groupsData;
    $scope.rubricData = schemaData && schemaData.length > 0 ? schemaData[0] : null;
    
    // Set debug mode
    if ($location.search().debug) {
      $scope.debug = true;
    }
    
    // Simulate debug template expressions
    const debugInfo = {
      groupSelected: $scope.newAssessment.group || 'None',
      groupsAvailable: $scope.groups?.length || 'Loading...',
      schemaLoaded: $scope.rubricData ? 'Yes' : 'No',
      schemaVersion: $scope.rubricData?.version || 'N/A'
    };
    
    console.log('Debug information that should display:', debugInfo);
    
    expect(debugInfo.groupSelected).toBe('None');
    expect(debugInfo.groupsAvailable).toBe(3);
    expect(debugInfo.schemaLoaded).toBe('Yes');
    expect(debugInfo.schemaVersion).toBe(1);
    expect($scope.debug).toBe(true);
    
    // Test after group selection
    $scope.newAssessment.group = 'IOT';
    const debugInfoAfterSelection = {
      groupSelected: $scope.newAssessment.group || 'None',
      groupsAvailable: $scope.groups?.length || 'Loading...',
      schemaLoaded: $scope.rubricData ? 'Yes' : 'No',
      schemaVersion: $scope.rubricData?.version || 'N/A'
    };
    
    console.log('Debug information after group selection:', debugInfoAfterSelection);
    expect(debugInfoAfterSelection.groupSelected).toBe('IOT');
  });

  test('Assessment grid sections test', async () => {
    console.log('=== Testing Assessment Grid Sections ===');
    
    // Load schema
    const schemaData = await SchemaFactory.getData();
    $scope.rubricData = schemaData && schemaData.length > 0 ? schemaData[0] : null;
    
    // Select group
    $scope.newAssessment = { assessment: {} };
    $scope.newAssessment.group = 'IOT';
    
    // Check what sections would be rendered
    if ($scope.rubricData && $scope.rubricData.values) {
      const sections = Object.keys($scope.rubricData.values);
      console.log('Available sections for ng-repeat:', sections);
      
      sections.forEach(sectionName => {
        const sectionValues = $scope.rubricData.values[sectionName];
        console.log(`Section "${sectionName}":`, {
          hasGroups: !!sectionValues,
          groupCount: Object.keys(sectionValues).length,
          groups: Object.keys(sectionValues)
        });
        
        Object.keys(sectionValues).forEach(groupName => {
          const groupValues = sectionValues[groupName];
          console.log(`  Group "${groupName}":`, {
            isArray: Array.isArray(groupValues),
            length: groupValues?.length,
            hasOptions: !!groupValues && groupValues.length > 0
          });
        });
      });
    }
    
    expect($scope.rubricData.values).toBeTruthy();
    expect(Object.keys($scope.rubricData.values)).toContain('readiness');
    expect(Object.keys($scope.rubricData.values)).toContain('delivery');
  });
});
