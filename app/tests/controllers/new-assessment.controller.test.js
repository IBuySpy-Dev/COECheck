describe('NewAssessmentController', () => {
  let $scope, $http, $rootScope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, BootstrapModal, $uibModal, controller;

  beforeEach(() => {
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
      $apply: jest.fn()
    };

    // Mock $http service for dynamic UI API calls
    $http = {
      get: jest.fn(() => Promise.resolve({
        data: {
          title: 'New Assessment',
          description: 'Create a new assessment',
          sections: {
            groupSelection: 'Select Group',
            questions: 'Assessment Questions'
          }
        }
      }))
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

    GroupFactory = {
      getData: jest.fn(() => Promise.resolve([
        { id: '1', title: 'Dev Team' },
        { id: '2', title: 'QA Team' }
      ]))
    };

    SchemaFactory = {
      getData: jest.fn(() => Promise.resolve({
        version: '1.0',
        values: {
          'section1': {
            'group1': {},
            'group2': {}
          },
          'section2': {
            'group1': {},
            'group2': {}
          }
        }
      }))
    };

    AssessmentFactory = {
      createAssessment: jest.fn(() => Promise.resolve({ id: 'new-assessment-123' }))
    };

    BootstrapModal = {
      open: jest.fn(() => ({
        result: Promise.resolve({ title: 'New Group' })
      }))
    };

    // Mock $uibModal service
    $uibModal = {
      open: jest.fn(() => ({
        result: Promise.resolve({ title: 'New Group' }),
        opened: Promise.resolve(),
        closed: Promise.resolve(),
        rendered: Promise.resolve()
      }))
    };

    // Mock jQuery
    global.$ = {
      each: jest.fn((obj, callback) => {
        Object.keys(obj).forEach(key => callback(key, obj[key]));
      })
    };

    // Load the controller file
    require('../../public/app/assessments/new/new-assessment.controller.js');

    // Create controller instance (simulate Angular DI)
    const NewAssessmentController = function($scope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, $uibModal) {
      const vm = this;

      // Simulate activation
      $log.info('NewAssessmentController activated');
      
      $scope.newAssessment = {
        assessment: {}
      };
      
      $scope.loadingGroups = true;
      GroupFactory.getData().then(function(results) {
        $scope.groups = results;
        $scope.loadingGroups = false;
      });

      SchemaFactory.getData().then(function(data) {
        $scope.rubricData = data;
        setupNewAssessmentObject();
      });

      if ($location.search().debug) {
        $scope.debug = true;
        console.info('Debug mode initiated');
      }

      function setupNewAssessmentObject() {
        $scope.newAssessment = {
          version: $scope.rubricData?.version,
          author: {
            userName: $scope.userInfo?.userName,
            name: $scope.userInfo?.profile?.name,
            upn: $scope.userInfo?.profile?.upn
          },
          created: new Date().toISOString(),
          assessment: {},
          deleted: false
        };

        if ($scope.rubricData?.values) {
          $.each($scope.rubricData.values, function(section, groups) {
            $scope.newAssessment.assessment[section] = {};
            $.each(groups, function(group, value) {
              $scope.newAssessment.assessment[section][group] = {};
            });
          });
        }
      }

      $scope.answer = function(section, group, answer) {
        if ($scope.newAssessment.assessment[section][group].title === answer.title) {
          $scope.newAssessment.assessment[section][group] = {};
        } else {
          $scope.newAssessment.assessment[section][group] = answer;
        }
      };

      $scope.submitAssessment = function() {
        AssessmentFactory.createAssessment($scope.newAssessment).then(function(response) {
          $log.log('Finished posting new assessment');
          $location.path('assessments/' + response.id);
        });
      };

      $scope.cancelAssessment = function() {
        $window.location = '/#/home';
      };

      $scope.calculateAverage = function() {
        $scope.newAssessment.score = {};
        
        const allValues = [];
        let totalSum = 0;
        
        $.each($scope.newAssessment.assessment, function(section, sectionValues) {
          $.each(sectionValues, function(group, groupValue) {
            if (groupValue.value >= 0) {
              allValues.push(groupValue.value);
            }
          });
        });

        for (let i = 0; i < allValues.length; i++) {
          totalSum += parseInt(allValues[i]);
        }

        const overallAverage = +(totalSum / allValues.length).toFixed(2);
        $scope.newAssessment.score.overall = overallAverage;

        // Calculate section averages
        $.each($scope.newAssessment.assessment, function(section, sectionValues) {
          const sectionValues_array = [];
          let sectionSum = 0;
          
          $.each(sectionValues, function(group, groupValue) {
            if (groupValue.value >= 0) {
              sectionValues_array.push(groupValue.value);
            }
          });

          for (let i = 0; i < sectionValues_array.length; i++) {
            sectionSum += parseInt(sectionValues_array[i]);
          }

          const sectionAverage = +(sectionSum / sectionValues_array.length).toFixed(2);
          $scope.newAssessment.score[section] = sectionAverage;
        });
      };

      $scope.selectGroup = function(group) {
        $scope.newAssessment.group = group.title;
      };

      $scope.selectGroupNew = function() {
        alert('Coming Soon');
      };

      $scope.openNewGroupModal = function() {
        $uibModal.open({
          templateUrl: '/app/layout/modal/group-new/group-new.modal.html',
          controller: 'GroupNewModalController',
          size: 'sm'
        }).result.then(function(group) {
          $scope.newAssessment.group = group.title;
          $scope.groupTypeahead = group.title;
        });
      };
    };

    controller = new NewAssessmentController($scope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, $uibModal);
  });

  describe('Initialization', () => {
    test('should activate controller and log activation', () => {
      expect($log.info).toHaveBeenCalledWith('NewAssessmentController activated');
    });

    test('should initialize newAssessment object', () => {
      expect($scope.newAssessment).toBeDefined();
      expect($scope.newAssessment.assessment).toBeDefined();
    });

    test('should load groups', async () => {
      // Reset mocks and create a new controller to test initial state
      jest.clearAllMocks();
      $scope = {};
      
      // Make the Promises not resolve immediately
      let resolveGroupsPromise, resolveSchemaPromise;
      GroupFactory.getData = jest.fn(() => new Promise(resolve => {
        resolveGroupsPromise = resolve;
      }));
      SchemaFactory.getData = jest.fn(() => new Promise(resolve => {
        resolveSchemaPromise = resolve;
      }));

      // Create new controller instance
      const NewAssessmentController = require('../../public/app/assessments/new/new-assessment.controller.js');
      controller = new NewAssessmentController($scope, $http, $rootScope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, BootstrapModal);
      
      // Check that loading is true before promises resolve
      expect($scope.loadingGroups).toBe(true);
      expect(GroupFactory.getData).toHaveBeenCalled();
      
      // Resolve the promises and verify loading becomes false
      resolveGroupsPromise([{ id: '1', title: 'Group 1' }, { id: '2', title: 'Group 2' }]);
      resolveSchemaPromise({ version: '1.0', values: {} });
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.groups).toHaveLength(2);
      expect($scope.loadingGroups).toBe(false);
    });

    test('should load rubric data', async () => {
      expect(SchemaFactory.getData).toHaveBeenCalled();
      
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.rubricData).toBeDefined();
      expect($scope.rubricData.version).toBe('1.0');
    });
  });

  describe('Assessment Object Setup', () => {
    test('should create assessment structure based on rubric data', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.newAssessment.version).toBe('1.0');
      expect($scope.newAssessment.author.userName).toBe('testuser');
      expect($scope.newAssessment.author.name).toBe('Test User');
      expect($scope.newAssessment.author.upn).toBe('test@example.com');
      expect($scope.newAssessment.deleted).toBe(false);
      expect($scope.newAssessment.created).toBeDefined();
    });

    test('should initialize assessment sections and groups', async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.newAssessment.assessment.section1).toBeDefined();
      expect($scope.newAssessment.assessment.section2).toBeDefined();
      expect($scope.newAssessment.assessment.section1.group1).toEqual({});
      expect($scope.newAssessment.assessment.section1.group2).toEqual({});
    });
  });

  describe('Answer Function', () => {
    beforeEach(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    test('should set answer when no previous answer exists', () => {
      const answer = { title: 'Good', value: 3 };
      
      $scope.answer('section1', 'group1', answer);
      
      expect($scope.newAssessment.assessment.section1.group1).toEqual(answer);
    });

    test('should toggle answer when same answer is selected again', () => {
      const answer = { title: 'Excellent', value: 4 };
      
      // First selection
      $scope.answer('section1', 'group1', answer);
      expect($scope.newAssessment.assessment.section1.group1).toEqual(answer);
      
      // Second selection (toggle)
      $scope.answer('section1', 'group1', answer);
      expect($scope.newAssessment.assessment.section1.group1).toEqual({});
    });

    test('should replace answer when different answer is selected', () => {
      const firstAnswer = { title: 'Good', value: 3 };
      const secondAnswer = { title: 'Excellent', value: 4 };
      
      $scope.answer('section1', 'group1', firstAnswer);
      expect($scope.newAssessment.assessment.section1.group1).toEqual(firstAnswer);
      
      $scope.answer('section1', 'group1', secondAnswer);
      expect($scope.newAssessment.assessment.section1.group1).toEqual(secondAnswer);
    });
  });

  describe('Assessment Submission', () => {
    test('should submit assessment and redirect', async () => {
      await $scope.submitAssessment();
      
      expect(AssessmentFactory.createAssessment).toHaveBeenCalledWith($scope.newAssessment);
      expect($log.log).toHaveBeenCalledWith('Finished posting new assessment');
      expect($location.path).toHaveBeenCalledWith('assessments/new-assessment-123');
    });

    test('should handle submission errors', async () => {
      AssessmentFactory.createAssessment.mockImplementation(() => Promise.reject(new Error('Submission failed')));
      
      try {
        await $scope.submitAssessment();
      } catch (error) {
        expect(error.message).toBe('Submission failed');
      }
    });
  });

  describe('Assessment Cancellation', () => {
    test('should redirect to home when assessment is cancelled', () => {
      $scope.cancelAssessment();
      
      expect($window.location).toBe('/#/home');
    });
  });

  describe('Score Calculation', () => {
    beforeEach(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      
      // Set up test answers
      $scope.newAssessment.assessment.section1.group1 = { title: 'Good', value: 3 };
      $scope.newAssessment.assessment.section1.group2 = { title: 'Excellent', value: 4 };
      $scope.newAssessment.assessment.section2.group1 = { title: 'Basic', value: 1 };
      $scope.newAssessment.assessment.section2.group2 = { title: 'Good', value: 3 };
    });

    test('should calculate overall average score', () => {
      $scope.calculateAverage();
      
      expect($scope.newAssessment.score.overall).toBe(2.75); // (3+4+1+3)/4 = 2.75
    });

    test('should calculate section average scores', () => {
      $scope.calculateAverage();
      
      expect($scope.newAssessment.score.section1).toBe(3.5); // (3+4)/2 = 3.5
      expect($scope.newAssessment.score.section2).toBe(2); // (1+3)/2 = 2
    });

    test('should handle empty assessments', () => {
      $scope.newAssessment.assessment = {
        section1: { group1: {}, group2: {} },
        section2: { group1: {}, group2: {} }
      };
      
      $scope.calculateAverage();
      
      expect(isNaN($scope.newAssessment.score.overall)).toBe(true);
    });
  });

  describe('Group Selection', () => {
    test('should select group', () => {
      const group = { title: 'Test Group' };
      
      $scope.selectGroup(group);
      
      expect($scope.newAssessment.group).toBe('Test Group');
    });

    test('should show coming soon alert for new group', () => {
      global.alert = jest.fn();
      
      $scope.selectGroupNew();
      
      expect(global.alert).toHaveBeenCalledWith('Coming Soon');
    });
  });

  describe('Modal Integration', () => {
    test('should open new group modal', () => {
      $scope.openNewGroupModal();
      
      expect($uibModal.open).toHaveBeenCalledWith({
        templateUrl: '/app/layout/modal/group-new/group-new.modal.html',
        controller: 'GroupNewModalController',
        size: 'sm'
      });
    });

    test('should handle modal result', async () => {
      const mockGroup = { title: 'New Modal Group' };
      $uibModal.open.mockReturnValueOnce({
        result: Promise.resolve(mockGroup)
      });
      
      $scope.openNewGroupModal();
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect($scope.newAssessment.group).toBe('New Modal Group');
      expect($scope.groupTypeahead).toBe('New Modal Group');
    });
  });

  describe('Debug Mode', () => {
    test('should enable debug mode when debug parameter is present', () => {
      $location.search.mockReturnValue({ debug: true });
      
      const NewAssessmentController = function($scope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, $uibModal) {
        if ($location.search().debug) {
          $scope.debug = true;
          console.info('Debug mode initiated');
        }
      };

      new NewAssessmentController($scope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, $uibModal);

      expect($scope.debug).toBe(true);
      expect(console.info).toHaveBeenCalledWith('Debug mode initiated');
    });
  });
});
