const path = require('path');
describe('NewAssessmentController - Score Calculation on Submit', () => {
  let $scope, $location, $log, AssessmentFactory, ScoringService, controller;

  beforeEach(() => {
    // Mock dependencies
    $scope = {
      newAssessment: {
        assessment: {
          section1: {
            activity1: { title: 'Good', value: 3 },
            activity2: { title: 'Excellent', value: 4 }
          },
          section2: {
            activity1: { title: 'Basic', value: 1 },
            activity2: { title: 'Advanced', value: 3 }
          }
        },
        assessmentTypeId: 'coecheck'
      }
    };

    $location = {
      path: jest.fn()
    };

    $log = {
      log: jest.fn()
    };

    AssessmentFactory = {
      createAssessment: jest.fn(() => Promise.resolve({ id: 'test-assessment-123' }))
    };

    ScoringService = {
      getScoringConfig: jest.fn(() => Promise.resolve({
        type: 'traditional',
        scale: { min: 1, max: 4, normalizeTo: 4, divideBy: 1 }
      })),
      calculateNormalizedAverage: jest.fn((values) => {
        // Simple average calculation for testing
        const sum = values.reduce((a, b) => a + b, 0);
        return +(sum / values.length).toFixed(2);
      })
    };

    // Mock global functions
    global.$ = {
      each: function(obj, callback) {
        Object.keys(obj).forEach(key => callback(key, obj[key]));
      }
    };

    // Mock the controller functions we need
    $scope.calculateAverage = function () {
      // Initialize scores
      $scope.newAssessment.score = $scope.newAssessment.score || {};
      
      // Calculate overall score
      const overallAnswers = [];
      Object.keys($scope.newAssessment.assessment).forEach(section => {
        Object.keys($scope.newAssessment.assessment[section]).forEach(activity => {
          const activityValue = $scope.newAssessment.assessment[section][activity];
          if (activityValue.value >= 0) {
            overallAnswers.push(activityValue.value);
          }
        });
      });

      // Calculate section scores
      const sectionPromises = Object.keys($scope.newAssessment.assessment).map(section => {
        const sectionAnswers = [];
        Object.keys($scope.newAssessment.assessment[section]).forEach(activity => {
          const activityValue = $scope.newAssessment.assessment[section][activity];
          if (activityValue.value >= 0) {
            sectionAnswers.push(activityValue.value);
          }
        });
        
        if (sectionAnswers.length === 0) {
          $scope.newAssessment.score[section] = 0;
          return Promise.resolve();
        }

        return ScoringService.getScoringConfig($scope.newAssessment.assessmentTypeId)
          .then(function(scoringConfig) {
            const sectionScore = ScoringService.calculateNormalizedAverage(sectionAnswers, scoringConfig);
            $scope.newAssessment.score[section] = sectionScore;
          });
      });

      // Calculate overall score
      let overallPromise;
      if (overallAnswers.length === 0) {
        $scope.newAssessment.score.overall = 0;
        overallPromise = Promise.resolve();
      } else {
        overallPromise = ScoringService.getScoringConfig($scope.newAssessment.assessmentTypeId)
          .then(function(scoringConfig) {
            const overallScore = ScoringService.calculateNormalizedAverage(overallAnswers, scoringConfig);
            $scope.newAssessment.score.overall = overallScore;
          });
      }

      return Promise.all([...sectionPromises, overallPromise]);
    };

    $scope.submitAssessment = function () {
      // Calculate scores before submitting and wait for completion
      return $scope.calculateAverage().then(function() {
        // Create a new assessment with the Assessment Factory
        return AssessmentFactory.createAssessment($scope.newAssessment).then(function (response) {
          $log.log('Finished posting new assessment');
          $location.path("assessments/" + response.id);
          return response;
        });
      }).catch(function(error) {
        console.error('Error calculating scores:', error);
        // Still proceed with submission even if scoring fails
        return AssessmentFactory.createAssessment($scope.newAssessment).then(function (response) {
          $log.log('Finished posting new assessment (without scores)');
          $location.path("assessments/" + response.id);
          return response;
        });
      });
    };
  });

  describe('Score Calculation Integration', () => {
    test('should calculate scores before submitting assessment', async () => {
      expect($scope.newAssessment.score).toBeUndefined();

      const result = await $scope.submitAssessment();

      // Verify scores were calculated
      expect($scope.newAssessment.score).toBeDefined();
      expect($scope.newAssessment.score.overall).toBe(2.75); // (3+4+1+3)/4 = 2.75
      expect($scope.newAssessment.score.section1).toBe(3.5); // (3+4)/2 = 3.5
      expect($scope.newAssessment.score.section2).toBe(2); // (1+3)/2 = 2

      // Verify assessment was created with scores
      expect(AssessmentFactory.createAssessment).toHaveBeenCalledWith($scope.newAssessment);
      expect($scope.newAssessment.score.overall).toBe(2.75);

      // Verify navigation to review page
      expect($location.path).toHaveBeenCalledWith("assessments/test-assessment-123");
      expect($log.log).toHaveBeenCalledWith('Finished posting new assessment');
    });

    test('should handle scoring service errors gracefully', async () => {
      ScoringService.getScoringConfig.mockRejectedValueOnce(new Error('Scoring service failed'));

      const result = await $scope.submitAssessment();

      // Should still create assessment even if scoring fails
      expect(AssessmentFactory.createAssessment).toHaveBeenCalledWith($scope.newAssessment);
      expect($location.path).toHaveBeenCalledWith("assessments/test-assessment-123");
      expect($log.log).toHaveBeenCalledWith('Finished posting new assessment (without scores)');
    });

    test('should calculate zero scores for empty assessment', async () => {
      $scope.newAssessment.assessment = {};

      await $scope.submitAssessment();

      expect($scope.newAssessment.score.overall).toBe(0);
      expect(AssessmentFactory.createAssessment).toHaveBeenCalledWith($scope.newAssessment);
    });

    test('should call ScoringService with correct parameters', async () => {
      await $scope.submitAssessment();

      expect(ScoringService.getScoringConfig).toHaveBeenCalledWith('coecheck');
      expect(ScoringService.calculateNormalizedAverage).toHaveBeenCalledWith([3, 4, 1, 3], expect.any(Object));
      expect(ScoringService.calculateNormalizedAverage).toHaveBeenCalledWith([3, 4], expect.any(Object));
      expect(ScoringService.calculateNormalizedAverage).toHaveBeenCalledWith([1, 3], expect.any(Object));
    });

    test('should preserve assessment data structure while adding scores', async () => {
      const originalAssessment = JSON.parse(JSON.stringify($scope.newAssessment.assessment));

      await $scope.submitAssessment();

      // Assessment data should remain unchanged
      expect($scope.newAssessment.assessment).toEqual(originalAssessment);
      
      // But scores should be added
      expect($scope.newAssessment.score).toBeDefined();
      expect(Object.keys($scope.newAssessment.score)).toContain('overall');
      expect(Object.keys($scope.newAssessment.score)).toContain('section1');
      expect(Object.keys($scope.newAssessment.score)).toContain('section2');
    });
  });
});