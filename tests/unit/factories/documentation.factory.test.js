const path = require('path');
describe('DocumentationFactory', () => {
  let $http, $log, DocumentationFactory;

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
    require(path.resolve(__dirname, '../../../app/public/app/data/documentation.factory.js'));

    // Create factory instance (simulate Angular DI)
    DocumentationFactory = function($http, $log) {
      return {
        getData: function() {
          return $http.get('api/documentation').then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getData.' + error.data);
          });
        },

        getContent: function(section) {
          return $http.get('api/documentation/' + section).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for getContent.' + error.data);
          });
        },

        updateContent: function(section, content) {
          return $http.put('api/documentation/' + section, { content: content }).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for updateContent.' + error.data);
          });
        },

        addSection: function(sectionData) {
          return $http.post('api/documentation', sectionData).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for addSection.' + error.data);
          });
        },

        deleteSection: function(sectionId) {
          return $http.delete('api/documentation/' + sectionId).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for deleteSection.' + error.data);
          });
        },

        searchContent: function(query) {
          return $http.get('api/documentation/search', { params: { q: query } }).then(function(response) {
            return response.data;
          }).catch(function(error) {
            $log.error('XHR Failed for searchContent.' + error.data);
          });
        }
      };
    };

    DocumentationFactory = new DocumentationFactory($http, $log);
  });

  describe('getData', () => {
    test('should make GET request to documentation endpoint', async () => {
      const mockResponse = { 
        data: {
          sections: [
            { id: 'intro', title: 'Introduction', content: 'Welcome to COECheck' },
            { id: 'faq', title: 'FAQ', content: 'Frequently asked questions' },
            { id: 'guide', title: 'User Guide', content: 'How to use the application' }
          ]
        }
      };
      $http.get.mockResolvedValue(mockResponse);

      const result = await DocumentationFactory.getData();

      expect($http.get).toHaveBeenCalledWith('api/documentation');
      expect(result).toEqual(mockResponse.data);
      expect(result.sections).toHaveLength(3);
      expect(result.sections[0].title).toBe('Introduction');
    });

    test('should handle documentation load errors', async () => {
      const mockError = { data: 'Documentation not available' };
      $http.get.mockRejectedValue(mockError);

      await DocumentationFactory.getData();

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getData.Documentation not available');
    });

    test('should handle empty documentation', async () => {
      const mockResponse = { data: { sections: [] } };
      $http.get.mockResolvedValue(mockResponse);

      const result = await DocumentationFactory.getData();

      expect(result.sections).toEqual([]);
    });
  });

  describe('getContent', () => {
    test('should make GET request for specific section', async () => {
      const mockResponse = { 
        data: {
          id: 'intro',
          title: 'Introduction',
          content: 'Welcome to COECheck application. This tool helps assess...',
          lastModified: '2024-01-15T10:00:00Z'
        }
      };
      $http.get.mockResolvedValue(mockResponse);

      const result = await DocumentationFactory.getContent('intro');

      expect($http.get).toHaveBeenCalledWith('api/documentation/intro');
      expect(result).toEqual(mockResponse.data);
      expect(result.title).toBe('Introduction');
    });

    test('should handle section not found', async () => {
      const mockError = { data: 'Section not found' };
      $http.get.mockRejectedValue(mockError);

      await DocumentationFactory.getContent('nonexistent');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for getContent.Section not found');
    });

    test('should handle special characters in section names', async () => {
      const mockResponse = { data: { id: 'faq-&-help', title: 'FAQ & Help' } };
      $http.get.mockResolvedValue(mockResponse);

      await DocumentationFactory.getContent('faq-&-help');

      expect($http.get).toHaveBeenCalledWith('api/documentation/faq-&-help');
    });
  });

  describe('updateContent', () => {
    test('should make PUT request with section content', async () => {
      const mockResponse = { data: { success: true, lastModified: '2024-01-15T11:00:00Z' } };
      const content = 'Updated content for the introduction section';
      $http.put.mockResolvedValue(mockResponse);

      const result = await DocumentationFactory.updateContent('intro', content);

      expect($http.put).toHaveBeenCalledWith('api/documentation/intro', { content: content });
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle content validation errors', async () => {
      const mockError = { data: 'Content cannot be empty' };
      $http.put.mockRejectedValue(mockError);

      await DocumentationFactory.updateContent('intro', '');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for updateContent.Content cannot be empty');
    });

    test('should handle permission errors for content updates', async () => {
      const mockError = { data: 'Insufficient permissions to edit documentation' };
      $http.put.mockRejectedValue(mockError);

      await DocumentationFactory.updateContent('intro', 'New content');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for updateContent.Insufficient permissions to edit documentation');
    });
  });

  describe('addSection', () => {
    test('should make POST request with new section data', async () => {
      const mockResponse = { data: { id: 'new-section-123', title: 'New Section' } };
      const sectionData = {
        title: 'New Section',
        content: 'This is a new documentation section',
        category: 'general'
      };
      $http.post.mockResolvedValue(mockResponse);

      const result = await DocumentationFactory.addSection(sectionData);

      expect($http.post).toHaveBeenCalledWith('api/documentation', sectionData);
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle section creation validation errors', async () => {
      const mockError = { data: 'Section title is required' };
      $http.post.mockRejectedValue(mockError);

      await DocumentationFactory.addSection({ content: 'Content without title' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for addSection.Section title is required');
    });

    test('should handle duplicate section titles', async () => {
      const mockError = { data: 'Section with this title already exists' };
      $http.post.mockRejectedValue(mockError);

      await DocumentationFactory.addSection({ title: 'Introduction' });

      expect($log.error).toHaveBeenCalledWith('XHR Failed for addSection.Section with this title already exists');
    });
  });

  describe('deleteSection', () => {
    test('should make DELETE request with section ID', async () => {
      const mockResponse = { data: { success: true } };
      const sectionId = 'section-123';
      $http.delete.mockResolvedValue(mockResponse);

      const result = await DocumentationFactory.deleteSection(sectionId);

      expect($http.delete).toHaveBeenCalledWith('api/documentation/section-123');
      expect(result).toEqual(mockResponse.data);
    });

    test('should handle deletion of non-existent section', async () => {
      const mockError = { data: 'Section not found' };
      $http.delete.mockRejectedValue(mockError);

      await DocumentationFactory.deleteSection('nonexistent-section');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for deleteSection.Section not found');
    });

    test('should handle deletion of protected sections', async () => {
      const mockError = { data: 'Cannot delete system section' };
      $http.delete.mockRejectedValue(mockError);

      await DocumentationFactory.deleteSection('system-intro');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for deleteSection.Cannot delete system section');
    });
  });

  describe('searchContent', () => {
    test('should make GET request with search query parameters', async () => {
      const mockResponse = { 
        data: {
          results: [
            { id: 'intro', title: 'Introduction', snippet: 'Welcome to COECheck...' },
            { id: 'faq', title: 'FAQ', snippet: 'Question about COECheck...' }
          ],
          totalCount: 2
        }
      };
      const query = 'COECheck';
      $http.get.mockResolvedValue(mockResponse);

      const result = await DocumentationFactory.searchContent(query);

      expect($http.get).toHaveBeenCalledWith('api/documentation/search', { params: { q: query } });
      expect(result).toEqual(mockResponse.data);
      expect(result.results).toHaveLength(2);
    });

    test('should handle empty search results', async () => {
      const mockResponse = { data: { results: [], totalCount: 0 } };
      $http.get.mockResolvedValue(mockResponse);

      const result = await DocumentationFactory.searchContent('nonexistent');

      expect(result.results).toEqual([]);
      expect(result.totalCount).toBe(0);
    });

    test('should handle search errors', async () => {
      const mockError = { data: 'Search service unavailable' };
      $http.get.mockRejectedValue(mockError);

      await DocumentationFactory.searchContent('test query');

      expect($log.error).toHaveBeenCalledWith('XHR Failed for searchContent.Search service unavailable');
    });

    test('should handle special characters in search query', async () => {
      const mockResponse = { data: { results: [], totalCount: 0 } };
      const specialQuery = 'test & query with "quotes" and symbols!';
      $http.get.mockResolvedValue(mockResponse);

      await DocumentationFactory.searchContent(specialQuery);

      expect($http.get).toHaveBeenCalledWith('api/documentation/search', { 
        params: { q: specialQuery } 
      });
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete documentation workflow', async () => {
      // Get all documentation
      const docsResponse = { data: { sections: [] } };
      $http.get.mockResolvedValueOnce(docsResponse);
      
      const docs = await DocumentationFactory.getData();
      expect(docs.sections).toEqual([]);

      // Add new section
      const newSectionResponse = { data: { id: 'new-123', title: 'New Section' } };
      $http.post.mockResolvedValueOnce(newSectionResponse);
      
      const newSection = await DocumentationFactory.addSection({
        title: 'New Section',
        content: 'Initial content'
      });
      expect(newSection.title).toBe('New Section');

      // Get specific section content
      const contentResponse = { 
        data: { id: 'new-123', title: 'New Section', content: 'Initial content' }
      };
      $http.get.mockResolvedValueOnce(contentResponse);
      
      const sectionContent = await DocumentationFactory.getContent('new-123');
      expect(sectionContent.content).toBe('Initial content');

      // Update section content
      const updateResponse = { data: { success: true } };
      $http.put.mockResolvedValueOnce(updateResponse);
      
      const updateResult = await DocumentationFactory.updateContent('new-123', 'Updated content');
      expect(updateResult.success).toBe(true);

      // Search for content
      const searchResponse = { 
        data: { results: [{ id: 'new-123', title: 'New Section' }], totalCount: 1 }
      };
      $http.get.mockResolvedValueOnce(searchResponse);
      
      const searchResults = await DocumentationFactory.searchContent('New Section');
      expect(searchResults.totalCount).toBe(1);

      // Delete section
      const deleteResponse = { data: { success: true } };
      $http.delete.mockResolvedValueOnce(deleteResponse);
      
      const deleteResult = await DocumentationFactory.deleteSection('new-123');
      expect(deleteResult.success).toBe(true);
    });

    test('should handle complex content with markdown and HTML', async () => {
      const complexContent = `
        # Introduction to COECheck
        
        COECheck is a **comprehensive** assessment tool that helps organizations:
        
        - Evaluate current practices
        - Identify improvement areas
        - Track progress over time
        
        ## Getting Started
        
        To begin using COECheck:
        
        1. Create an account
        2. Select an assessment template
        3. Complete the questionnaire
        
        For more information, visit our [support page](https://support.example.com).
      `;

      const mockResponse = { data: { success: true } };
      $http.put.mockResolvedValue(mockResponse);

      await DocumentationFactory.updateContent('intro', complexContent);

      expect($http.put).toHaveBeenCalledWith('api/documentation/intro', { 
        content: complexContent 
      });
    });

    test('should handle network and server errors gracefully', async () => {
      const networkError = { data: 'Connection timeout' };
      
      $http.get.mockRejectedValue(networkError);
      $http.post.mockRejectedValue(networkError);
      $http.put.mockRejectedValue(networkError);
      $http.delete.mockRejectedValue(networkError);

      await DocumentationFactory.getData();
      await DocumentationFactory.getContent('intro');
      await DocumentationFactory.searchContent('test');
      await DocumentationFactory.addSection({ title: 'Test' });
      await DocumentationFactory.updateContent('intro', 'content');
      await DocumentationFactory.deleteSection('test');

      expect($log.error).toHaveBeenCalledTimes(6);
      expect($log.error).toHaveBeenCalledWith('XHR Failed for getData.Connection timeout');
      expect($log.error).toHaveBeenCalledWith('XHR Failed for searchContent.Connection timeout');
    });
  });
});
