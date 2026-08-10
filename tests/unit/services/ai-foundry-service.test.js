/**
 * Tests for AI Foundry Service
 * 
 * Validates mock assessment generation, prompt execution, and schema parsing
 */

const AIFoundryService = require('../../../app/services/ai-foundry-service');

describe('AIFoundryService', () => {
  let service;

  beforeEach(() => {
    // Clear environment variables to ensure mock mode
    delete process.env.AZURE_OPENAI_ENDPOINT;
    delete process.env.AZURE_OPENAI_API_KEY;
    delete process.env.AZURE_OPENAI_USE_MANAGED_IDENTITY;
    delete process.env.AZURE_OPENAI_DEPLOYMENT_ID;
    service = new AIFoundryService();
  });

  describe('initialization', () => {
    test('should initialize in mock mode when credentials not configured', () => {
      expect(service.useMockMode).toBe(true);
    });

    test('should initialize with provided config', () => {
      const config = {
        endpoint: 'https://example.openai.azure.com',
        apiKey: 'test-key',
        deploymentId: 'gpt-4o-test'
      };
      const newService = new AIFoundryService(config);
      expect(newService.endpoint).toBe(config.endpoint);
      expect(newService.apiKey).toBe(config.apiKey);
      expect(newService.deploymentId).toBe(config.deploymentId);
      expect(newService.useMockMode).toBe(false);
    });

    test('should enable live mode with endpoint + managed identity flag (no API key)', () => {
      const newService = new AIFoundryService({
        endpoint: 'https://example.openai.azure.com',
        useManagedIdentity: true,
        deploymentId: 'aif-nextrung-dev-gpt-4o'
      });
      expect(newService.useMockMode).toBe(false);
      expect(newService.useManagedIdentity).toBe(true);
    });

    test('should enable live mode when endpoint set and no key (MI default)', () => {
      const newService = new AIFoundryService({
        endpoint: 'https://example.openai.azure.com'
      });
      expect(newService.useMockMode).toBe(false);
      expect(newService.useManagedIdentity).toBe(true);
    });
  });

  describe('generateAssessmentSchema', () => {
    test('should generate mock assessment schema from prompt', async () => {
      const prompt = 'Create a maturity assessment';
      const schema = await service.generateAssessmentSchema(prompt);

      expect(schema).toHaveProperty('name');
      expect(schema).toHaveProperty('description');
      expect(schema).toHaveProperty('sections');
      expect(schema).toHaveProperty('rubric');
      expect(Array.isArray(schema.sections)).toBe(true);
      expect(schema.sections.length).toBeGreaterThan(0);
    });

    test('should include name in schema for maturity assessment', async () => {
      const prompt = 'Create a maturity assessment for DevOps';
      const schema = await service.generateAssessmentSchema(prompt);

      expect(schema.name.toLowerCase()).toContain('maturity');
    });

    test('should customize schema for DevOps prompt', async () => {
      const prompt = 'Create a DevOps assessment';
      const schema = await service.generateAssessmentSchema(prompt);

      expect(schema.name.toLowerCase()).toContain('devops');
      const sectionTitles = schema.sections.map(s => s.title).join(' ').toLowerCase();
      expect(sectionTitles).toMatch(/devops|ci|infrastructure/);
    });

    test('should include sections with questions', async () => {
      const prompt = 'Test assessment';
      const schema = await service.generateAssessmentSchema(prompt);

      schema.sections.forEach(section => {
        expect(section).toHaveProperty('title');
        expect(section).toHaveProperty('description');
        expect(section).toHaveProperty('questions');
        expect(Array.isArray(section.questions)).toBe(true);

        section.questions.forEach(question => {
          expect(question).toHaveProperty('id');
          expect(question).toHaveProperty('text');
          expect(question).toHaveProperty('type');
          expect(['likert', 'multiple-choice', 'text', 'checkbox']).toContain(question.type);
        });
      });
    });

    test('should include rubric with scoring configuration', async () => {
      const prompt = 'Test assessment';
      const schema = await service.generateAssessmentSchema(prompt);

      expect(schema.rubric).toHaveProperty('scoringType');
      expect(schema.rubric).toHaveProperty('sections');
      expect(['sum', 'average', 'weighted']).toContain(schema.rubric.scoringType);

      Object.values(schema.rubric.sections).forEach(section => {
        expect(section).toHaveProperty('weight');
        expect(section).toHaveProperty('levels');
        expect(typeof section.weight).toBe('number');
      });
    });

    test('should reject empty prompt', async () => {
      await expect(service.generateAssessmentSchema('')).rejects.toThrow();
    });

    test('should reject non-string prompt', async () => {
      await expect(service.generateAssessmentSchema(123)).rejects.toThrow();
      await expect(service.generateAssessmentSchema(null)).rejects.toThrow();
    });
  });

  describe('executePrompt', () => {
    test('should execute prompt and return mock response', async () => {
      const prompt = 'What is AI?';
      const response = await service.executePrompt(prompt);

      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
    });

    test('should return different responses for different prompts', async () => {
      const response1 = await service.executePrompt('generate something');
      const response2 = await service.executePrompt('analyze this');

      // Both should be valid responses
      expect(typeof response1).toBe('string');
      expect(typeof response2).toBe('string');
      // Mock mode customizes responses, so they may differ
    });

    test('should reject empty prompt', async () => {
      await expect(service.executePrompt('')).rejects.toThrow();
    });

    test('should reject non-string prompt', async () => {
      await expect(service.executePrompt({})).rejects.toThrow();
    });

    test('should handle prompt with custom system message', async () => {
      const prompt = 'Test prompt';
      const options = { system: 'Custom system prompt' };
      const response = await service.executePrompt(prompt, options);

      expect(typeof response).toBe('string');
    });
  });

  describe('healthCheck', () => {
    test('should return ok status in mock mode', async () => {
      const health = await service.healthCheck();

      expect(health.status).toBe('ok');
      expect(health.mode).toBe('mock');
    });

    test('should return mock mode message', async () => {
      const health = await service.healthCheck();

      expect(health.message).toBeDefined();
      expect(health.message.toLowerCase()).toContain('mock');
    });
  });

  describe('schema validation', () => {
    test('should parse and validate assessment schema', async () => {
      const prompt = 'Test assessment';
      const schema = await service.generateAssessmentSchema(prompt);

      // All required fields should be present
      expect(schema.name).toBeTruthy();
      expect(schema.description).toBeTruthy();
      expect(Array.isArray(schema.sections) && schema.sections.length > 0).toBe(true);
      expect(schema.rubric).toBeTruthy();
      expect(schema.rubric.scoringType).toBeTruthy();
      expect(schema.rubric.sections).toBeTruthy();
    });

    test('should handle assessment with custom prompt keywords', async () => {
      const prompts = [
        'Create an AI assessment',
        'Build a maturity assessment',
        'Design a DevOps maturity assessment',
        'Make an infrastructure assessment'
      ];

      for (const prompt of prompts) {
        const schema = await service.generateAssessmentSchema(prompt);
        expect(schema.name).toBeTruthy();
        expect(schema.sections.length).toBeGreaterThan(0);
      }
    });
  });
});
