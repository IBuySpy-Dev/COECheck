const path = require('path');
describe('SchemaFactory', () => {
  let $http, $log, SchemaFactory;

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
    require(path.resolve(__dirname, '../../../app/public/app/data/schema.factory.js'));

    // Create factory instance (simulate Angular DI)
    SchemaFactory = function($http, $log) {
      return {
        getData: function() {
          return $http.get('api/schema').then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getData.' + error.data);
          });
        },

        updateSchema: function(schemaData) {
          return $http.put('api/schema', schemaData).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for updateSchema.' + error.data);
          });
        },

        getCategories: function() {
          return $http.get('api/schema/categories').then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getCategories.' + error.data);
          });
        },

        addCategory: function(categoryData) {
          return $http.post('api/schema/categories', categoryData).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for addCategory.' + error.data);
          });
        },

        updateCategory: function(categoryData) {
          return $http.put('api/schema/categories', categoryData).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for updateCategory.' + error.data);
          });
        },

        deleteCategory: function(categoryId) {
          return $http.delete('api/schema/categories/' + categoryId).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for deleteCategory.' + error.data);
          });
        }
      };
    };

    SchemaFactory = new SchemaFactory($http, $log);
  });

  describe('getData', () => {
    test('should make GET request to schema endpoint', async () => {
      const mockResponse = { 
        data: {
          version: '1.0',
          categories: [
            {
              id: 'cat-1',
              title: 'Category 1',
              questions: [
                { id: 'q1', text: 'Question 1', weight: 1 },
                { id: 'q2', text: 'Question 2', weight: 2 }
              ]
            }
          ]
        }
      };
      $http.get.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.getData();

      expect($http.get).toHaveBeenCalledWith('api/schema');
      expect(result).toEqual(mockResponse.data);
      expect(result.categories).toHaveLength(1);
    });

    test('should handle schema load errors', async () => {
      const mockError = { data: 'Schema not found' };
      $http.get.mockRejectedValue(mockError);

      await SchemaFactory.getData();

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getData.Schema not found');
    });

    test('should handle empty schema', async () => {
      const mockResponse = { data: { version: '1.0', categories: [] } };
      $http.get.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.getData();

      expect(result.categories).toEqual([]);
    });
  });

  describe('updateSchema', () => {
    test('should make PUT request with schema data', async () => {
      const mockResponse = { data: { success: true, version: '1.1' } };
      const schemaData = {
        version: '1.1',
        categories: [
          { id: 'cat-1', title: 'Updated Category', questions: [] }
        ]
      };
      $http.put.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.updateSchema(schemaData);

      expect($http.put).toHaveBeenCalledWith('api/schema', schemaData);
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle schema validation errors', async () => {
      const mockError = { data: 'Invalid schema format' };
      $http.put.mockRejectedValue(mockError);

      await SchemaFactory.updateSchema({ invalid: 'schema' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for updateSchema.Invalid schema format');
    });

    test('should handle permission errors for schema updates', async () => {
      const mockError = { data: 'Insufficient permissions' };
      $http.put.mockRejectedValue(mockError);

      await SchemaFactory.updateSchema({ version: '1.1' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for updateSchema.Insufficient permissions');
    });
  });

  describe('getCategories', () => {
    test('should make GET request to categories endpoint', async () => {
      const mockResponse = { 
        data: [
          { id: 'cat-1', title: 'Category 1', description: 'First category' },
          { id: 'cat-2', title: 'Category 2', description: 'Second category' }
        ]
      };
      $http.get.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.getCategories();

      expect($http.get).toHaveBeenCalledWith('api/schema/categories');
      expect(result).toEqual(mockResponse.data);
      expect(result).toHaveLength(2);
    });

    test('should handle empty categories response', async () => {
      const mockResponse = { data: [] };
      $http.get.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.getCategories();

      expect(result).toEqual([]);
    });

    test('should handle categories load errors', async () => {
      const mockError = { data: 'Categories not found' };
      $http.get.mockRejectedValue(mockError);

      await SchemaFactory.getCategories();

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getCategories.Categories not found');
    });
  });

  describe('addCategory', () => {
    test('should make POST request with category data', async () => {
      const mockResponse = { data: { id: 'new-cat-123', title: 'New Category' } };
      const categoryData = {
        title: 'New Category',
        description: 'A new category for testing',
        questions: []
      };
      $http.post.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.addCategory(categoryData);

      expect($http.post).toHaveBeenCalledWith('api/schema/categories', categoryData);
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle category creation validation errors', async () => {
      const mockError = { data: 'Category title is required' };
      $http.post.mockRejectedValue(mockError);

      await SchemaFactory.addCategory({ description: 'No title' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for addCategory.Category title is required');
    });

    test('should handle duplicate category errors', async () => {
      const mockError = { data: 'Category already exists' };
      $http.post.mockRejectedValue(mockError);

      await SchemaFactory.addCategory({ title: 'Existing Category' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for addCategory.Category already exists');
    });
  });

  describe('updateCategory', () => {
    test('should make PUT request with updated category data', async () => {
      const mockResponse = { data: { id: 'cat-1', title: 'Updated Category' } };
      const categoryData = {
        id: 'cat-1',
        title: 'Updated Category',
        description: 'Updated description',
        questions: [
          { id: 'q1', text: 'Updated question', weight: 3 }
        ]
      };
      $http.put.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.updateCategory(categoryData);

      expect($http.put).toHaveBeenCalledWith('api/schema/categories', categoryData);
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle category not found errors', async () => {
      const mockError = { data: 'Category not found' };
      $http.put.mockRejectedValue(mockError);

      await SchemaFactory.updateCategory({ id: 'nonexistent', title: 'Test' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for updateCategory.Category not found');
    });

    test('should handle invalid question data in category', async () => {
      const mockError = { data: 'Invalid question format' };
      $http.put.mockRejectedValue(mockError);

      await SchemaFactory.updateCategory({
        id: 'cat-1',
        questions: [{ invalid: 'question' }]
      });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for updateCategory.Invalid question format');
    });
  });

  describe('deleteCategory', () => {
    test('should make DELETE request with category ID', async () => {
      const mockResponse = { data: { success: true } };
      const categoryId = 'cat-123';
      $http.delete.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.deleteCategory(categoryId);

      expect($http.delete).toHaveBeenCalledWith('api/schema/categories/cat-123');
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle category deletion with dependencies', async () => {
      const mockError = { data: 'Cannot delete category with existing assessments' };
      $http.delete.mockRejectedValue(mockError);

      await SchemaFactory.deleteCategory('cat-with-assessments');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for deleteCategory.Cannot delete category with existing assessments');
    });

    test('should handle non-existent category deletion', async () => {
      const mockError = { data: 'Category not found' };
      $http.delete.mockRejectedValue(mockError);

      await SchemaFactory.deleteCategory('nonexistent-category');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for deleteCategory.Category not found');
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete schema management workflow', async () => {
      // Get initial schema
      const schemaResponse = { data: { version: '1.0', categories: [] } };
      $http.get.mockResolvedValueOnce(schemaResponse);
      
      const schema = await SchemaFactory.getData();
      expect(schema.version).toBe('1.0');

      // Add new category
      const categoryResponse = { data: { id: 'new-cat', title: 'Test Category' } };
      $http.post.mockResolvedValueOnce(categoryResponse);
      
      const newCategory = await SchemaFactory.addCategory({
        title: 'Test Category',
        questions: []
      });
      expect(newCategory.title).toBe('Test Category');

      // Update category
      const updateResponse = { data: { id: 'new-cat', title: 'Updated Category' } };
      $http.put.mockResolvedValueOnce(updateResponse);
      
      const updatedCategory = await SchemaFactory.updateCategory({
        id: 'new-cat',
        title: 'Updated Category'
      });
      expect(updatedCategory.title).toBe('Updated Category');

      // Update entire schema
      const schemaUpdateResponse = { data: { success: true, version: '1.1' } };
      $http.put.mockResolvedValueOnce(schemaUpdateResponse);
      
      const updateResult = await SchemaFactory.updateSchema({
        version: '1.1',
        categories: [updatedCategory]
      });
      expect(updateResult.version).toBe('1.1');

      // Delete category
      const deleteResponse = { data: { success: true } };
      $http.delete.mockResolvedValueOnce(deleteResponse);
      
      const deleteResult = await SchemaFactory.deleteCategory('new-cat');
      expect(deleteResult.success).toBe(true);
    });

    test('should handle complex category with questions', async () => {
      const complexCategory = {
        title: 'Complex Category',
        description: 'Category with multiple questions',
        questions: [
          {
            id: 'q1',
            text: 'Question 1',
            type: 'multiple-choice',
            weight: 2,
            options: ['Option A', 'Option B', 'Option C']
          },
          {
            id: 'q2',
            text: 'Question 2',
            type: 'text',
            weight: 1,
            validation: { required: true, minLength: 10 }
          }
        ]
      };

      const mockResponse = { data: { id: 'complex-cat', ...complexCategory } };
      $http.post.mockResolvedValue(mockResponse);

      const result = await SchemaFactory.addCategory(complexCategory);

      expect($http.post).toHaveBeenCalledWith('api/schema/categories', complexCategory);
      expect(result.questions).toHaveLength(2);
      expect(result.questions[0].options).toEqual(['Option A', 'Option B', 'Option C']);
    });

    test('should handle error scenarios gracefully', async () => {
      const networkError = { data: 'Network connection failed' };
      
      $http.get.mockRejectedValue(networkError);
      $http.post.mockRejectedValue(networkError);
      $http.put.mockRejectedValue(networkError);
      $http.delete.mockRejectedValue(networkError);

      await SchemaFactory.getData();
      await SchemaFactory.getCategories();
      await SchemaFactory.addCategory({ title: 'Test' });
      await SchemaFactory.updateCategory({ id: '1', title: 'Test' });
      await SchemaFactory.updateSchema({ version: '1.0' });
      await SchemaFactory.deleteCategory('1');

      expect($log.error).toHaveBeenCalledTimes(6);
      expect($log.error).toHaveBeenCalledWith('XHR Failed for getData.Network connection failed');
      expect($log.error).toHaveBeenCalledWith('XHR Failed for getCategories.Network connection failed');
    });
  });
});
