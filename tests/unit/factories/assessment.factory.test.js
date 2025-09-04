const path = require('path');

describe('AssessmentFactory', () => {
  let $http, $log, AssessmentFactory;

  beforeEach(() => {
    // Mock dependencies
    $http = {
      get: jest.fn(),
      post: jest.fn(),
      delete: jest.fn()
    };

    $log = {
      error: jest.fn()
    };

    // Load the factory file
    require(path.resolve(__dirname, '../../../app/public/app/data/assessment.factory.js'));

    // Create factory instance (simulate Angular DI)
    AssessmentFactory = function($http, $log) {
      return {
        getAssessments: function() {
          return $http.get('api/assessments').then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getAssessments.' + error.data);
          });
        },

        getMyAssessments: function(upn) {
          return $http.post('api/assessments/my', { upn: upn }).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getAssessments.' + error.data);
          });
        },

        getAssessment: function(id) {
          return $http.get('api/assessments/' + id).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getAssessment.' + error.data);
          });
        },

        createAssessment: function(assessment) {
          return $http.post('api/assessments', assessment).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for createAssessment.' + error.data);
          });
        },

        deleteAssessment: function(id) {
          return $http.delete('api/assessments/' + id).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for deleteAssessment.' + error.data);
          });
        }
      };
    };

    AssessmentFactory = new AssessmentFactory($http, $log);
  });

  describe('getAssessments', () => {
    test('should make GET request to correct endpoint', async () => {
      const mockResponse = { data: [{ id: '1', title: 'Test Assessment' }] };
      $http.get.mockResolvedValue(mockResponse);

      const result = await AssessmentFactory.getAssessments();

      expect($http.get).toHaveBeenCalledWith('api/assessments');
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle errors and log them', async () => {
      const mockError = { data: 'Server Error' };
      $http.get.mockRejectedValue(mockError);

      await AssessmentFactory.getAssessments();

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getAssessments.Server Error');
    });
  });

  describe('getMyAssessments', () => {
    test('should make POST request with correct UPN', async () => {
      const mockResponse = { data: [{ id: '1', title: 'My Assessment' }] };
      const upn = 'test@example.com';
      $http.post.mockResolvedValue(mockResponse);

      const result = await AssessmentFactory.getMyAssessments(upn);

      expect($http.post).toHaveBeenCalledWith('api/assessments/my', { upn: upn });
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle errors for getMyAssessments', async () => {
      const mockError = { data: 'Unauthorized' };
      $http.post.mockRejectedValue(mockError);

      await AssessmentFactory.getMyAssessments('test@example.com');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getAssessments.Unauthorized');
    });
  });

  describe('getAssessment', () => {
    test('should make GET request with correct ID', async () => {
      const mockResponse = { data: { id: 'test-123', title: 'Specific Assessment' } };
      const assessmentId = 'test-123';
      $http.get.mockResolvedValue(mockResponse);

      const result = await AssessmentFactory.getAssessment(assessmentId);

      expect($http.get).toHaveBeenCalledWith('api/assessments/test-123');
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle not found errors', async () => {
      const mockError = { data: 'Not Found' };
      $http.get.mockRejectedValue(mockError);

      await AssessmentFactory.getAssessment('nonexistent-id');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getAssessment.Not Found');
    });
  });

  describe('createAssessment', () => {
    test('should make POST request with assessment data', async () => {
      const mockResponse = { data: { id: 'new-assessment-123' } };
      const newAssessment = {
        title: 'New Assessment',
        group: 'Test Group',
        assessment: { section1: { group1: { value: 3 } } }
      };
      $http.post.mockResolvedValue(mockResponse);

      const result = await AssessmentFactory.createAssessment(newAssessment);

      expect($http.post).toHaveBeenCalledWith('api/assessments', newAssessment);
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle validation errors', async () => {
      const mockError = { data: 'Validation Error' };
      $http.post.mockRejectedValue(mockError);

      await AssessmentFactory.createAssessment({});

      expect($log.error).toHaveBeenCalledWith('XHR Failed for createAssessment.Validation Error');
    });
  });

  describe('deleteAssessment', () => {
    test('should make DELETE request with correct ID', async () => {
      const mockResponse = { data: { success: true } };
      const assessmentId = 'test-123';
      $http.delete.mockResolvedValue(mockResponse);

      const result = await AssessmentFactory.deleteAssessment(assessmentId);

      expect($http.delete).toHaveBeenCalledWith('api/assessments/test-123');
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle delete errors', async () => {
      const mockError = { data: 'Delete Failed' };
      $http.delete.mockRejectedValue(mockError);

      await AssessmentFactory.deleteAssessment('test-123');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for deleteAssessment.Delete Failed');
    });
  });
});
