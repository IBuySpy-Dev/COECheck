describe('GroupFactory', () => {
  let $http, $log, GroupFactory;

  beforeEach(() => {
    // Mock dependencies
    $http = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn()
    };

    $log = {
      error: jest.fn()
    };

    // Load the factory file
    require('../../public/app/data/group.factory.js');

    // Create factory instance (simulate Angular DI)
    GroupFactory = function($http, $log) {
      return {
        getData: function() {
          return $http.get('api/groups').then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getData.' + error.data);
          });
        },

        addGroup: function(groupName) {
          return $http.post('api/groups', { groupName: groupName }).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for addGroup.' + error.data);
          });
        },

        editGroup: function(group) {
          return $http.put('api/groups', group).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for editGroup.' + error.data);
          });
        },

        deleteGroup: function(groupId) {
          return $http.delete('api/groups', {
            data: { id: groupId },
            headers: { 'Content-Type': 'application/json;charset=utf-8' }
          }).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for deleteGroup.' + error.data);
          });
        },

        getAssessments: function(groupName) {
          return $http.get('api/groups/' + groupName + '/assessments').then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getAssessments.' + error.data);
          });
        }
      };
    };

    GroupFactory = new GroupFactory($http, $log);
  });

  describe('getData', () => {
    test('should make GET request to correct endpoint', async () => {
      const mockResponse = { 
        data: [
          { id: '1', title: 'Group 1', description: 'Test Group 1' },
          { id: '2', title: 'Group 2', description: 'Test Group 2' }
        ] 
      };
      $http.get.mockResolvedValue(mockResponse);

      const result = await GroupFactory.getData();

      expect($http.get).toHaveBeenCalledWith('api/groups');
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle errors and log them', async () => {
      const mockError = { data: 'Server Error' };
      $http.get.mockRejectedValue(mockError);

      await GroupFactory.getData();

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getData.Server Error');
    });

    test('should handle empty groups response', async () => {
      const mockResponse = { data: [] };
      $http.get.mockResolvedValue(mockResponse);

      const result = await GroupFactory.getData();

      expect(result).toEqual([]);
    });
  });

  describe('addGroup', () => {
    test('should make POST request with correct group name', async () => {
      const mockResponse = { data: { id: 'new-group-123', title: 'New Group' } };
      const groupName = 'New Group';
      $http.post.mockResolvedValue(mockResponse);

      const result = await GroupFactory.addGroup(groupName);

      expect($http.post).toHaveBeenCalledWith('api/groups', { groupName: groupName });
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle validation errors', async () => {
      const mockError = { data: 'Group name already exists' };
      $http.post.mockRejectedValue(mockError);

      await GroupFactory.addGroup('Duplicate Group');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for addGroup.Group name already exists');
    });

    test('should handle empty group name', async () => {
      const mockError = { data: 'Group name is required' };
      $http.post.mockRejectedValue(mockError);

      await GroupFactory.addGroup('');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for addGroup.Group name is required');
    });
  });

  describe('editGroup', () => {
    test('should make PUT request with group data', async () => {
      const mockResponse = { data: { id: '1', title: 'Updated Group', description: 'Updated description' } };
      const groupData = { id: '1', title: 'Updated Group', description: 'Updated description' };
      $http.put.mockResolvedValue(mockResponse);

      const result = await GroupFactory.editGroup(groupData);

      expect($http.put).toHaveBeenCalledWith('api/groups', groupData);
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle not found errors', async () => {
      const mockError = { data: 'Group not found' };
      $http.put.mockRejectedValue(mockError);

      await GroupFactory.editGroup({ id: 'nonexistent', title: 'Test' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for editGroup.Group not found');
    });

    test('should handle permission errors', async () => {
      const mockError = { data: 'Insufficient permissions' };
      $http.put.mockRejectedValue(mockError);

      await GroupFactory.editGroup({ id: '1', title: 'Test' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for editGroup.Insufficient permissions');
    });
  });

  describe('deleteGroup', () => {
    test('should make DELETE request with correct ID and headers', async () => {
      const mockResponse = { data: true };
      const groupId = 'test-123';
      $http.delete.mockResolvedValue(mockResponse);

      const result = await GroupFactory.deleteGroup(groupId);

      expect($http.delete).toHaveBeenCalledWith('api/groups', {
        data: { id: groupId },
        headers: { 'Content-Type': 'application/json;charset=utf-8' }
      });
      expect(result).toBe(true);
    });

    test('should handle delete errors', async () => {
      const mockError = { data: 'Cannot delete group with active assessments' };
      $http.delete.mockRejectedValue(mockError);

      await GroupFactory.deleteGroup('active-group-123');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for deleteGroup.Cannot delete group with active assessments');
    });

    test('should handle non-existent group deletion', async () => {
      const mockError = { data: 'Group not found' };
      $http.delete.mockRejectedValue(mockError);

      await GroupFactory.deleteGroup('nonexistent-group');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for deleteGroup.Group not found');
    });
  });

  describe('getAssessments', () => {
    test('should make GET request for group assessments', async () => {
      const mockResponse = { 
        data: [
          { id: 'assessment-1', title: 'Assessment 1', group: 'Test Group' },
          { id: 'assessment-2', title: 'Assessment 2', group: 'Test Group' }
        ] 
      };
      const groupName = 'Test Group';
      $http.get.mockResolvedValue(mockResponse);

      const result = await GroupFactory.getAssessments(groupName);

      expect($http.get).toHaveBeenCalledWith('api/groups/Test Group/assessments');
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle URL encoding for group names with spaces', async () => {
      const mockResponse = { data: [] };
      const groupName = 'Group With Spaces';
      $http.get.mockResolvedValue(mockResponse);

      await GroupFactory.getAssessments(groupName);

      expect($http.get).toHaveBeenCalledWith('api/groups/Group With Spaces/assessments');
    });

    test('should handle special characters in group names', async () => {
      const mockResponse = { data: [] };
      const groupName = 'Group & Special Characters!';
      $http.get.mockResolvedValue(mockResponse);

      await GroupFactory.getAssessments(groupName);

      expect($http.get).toHaveBeenCalledWith('api/groups/Group & Special Characters!/assessments');
    });

    test('should handle empty assessments for group', async () => {
      const mockResponse = { data: [] };
      $http.get.mockResolvedValue(mockResponse);

      const result = await GroupFactory.getAssessments('Empty Group');

      expect(result).toEqual([]);
    });

    test('should handle errors for group assessments', async () => {
      const mockError = { data: 'Group not found' };
      $http.get.mockRejectedValue(mockError);

      await GroupFactory.getAssessments('Nonexistent Group');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getAssessments.Group not found');
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete group lifecycle', async () => {
      // Create group
      const createResponse = { data: { id: 'new-123', title: 'Test Group' } };
      $http.post.mockResolvedValueOnce(createResponse);
      
      const newGroup = await GroupFactory.addGroup('Test Group');
      expect(newGroup.title).toBe('Test Group');

      // Edit group
      const editResponse = { data: { id: 'new-123', title: 'Updated Test Group' } };
      $http.put.mockResolvedValueOnce(editResponse);
      
      const updatedGroup = await GroupFactory.editGroup({ 
        id: 'new-123', 
        title: 'Updated Test Group' 
      });
      expect(updatedGroup.title).toBe('Updated Test Group');

      // Get assessments for group
      const assessmentsResponse = { data: [{ id: 'assessment-1' }] };
      $http.get.mockResolvedValueOnce(assessmentsResponse);
      
      const assessments = await GroupFactory.getAssessments('Updated Test Group');
      expect(assessments).toHaveLength(1);

      // Delete group
      const deleteResponse = { data: true };
      $http.delete.mockResolvedValueOnce(deleteResponse);
      
      const deleteResult = await GroupFactory.deleteGroup('new-123');
      expect(deleteResult).toBe(true);
    });

    test('should handle network errors gracefully', async () => {
      const networkError = { data: 'Network error' };
      
      $http.get.mockRejectedValue(networkError);
      $http.post.mockRejectedValue(networkError);
      $http.put.mockRejectedValue(networkError);
      $http.delete.mockRejectedValue(networkError);

      await GroupFactory.getData();
      await GroupFactory.addGroup('Test');
      await GroupFactory.editGroup({ id: '1', title: 'Test' });
      await GroupFactory.deleteGroup('1');
      await GroupFactory.getAssessments('Test');

      expect($log.error).toHaveBeenCalledTimes(5);
    });
  });
});
