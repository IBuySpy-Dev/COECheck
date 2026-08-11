/**
 * @jest-environment node
 * 
 * Tests for AI Generate Route
 * 
 * Validates the POST /generate-assessment endpoint and legacy /generate endpoint
 * Tests input validation, error handling, schema structure, and metadata
 */

const express = require('express');
const request = require('supertest');

// Mock the dependencies
jest.mock('../../../app/utility/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
  withReq: jest.fn((req, data) => data || {}),
}));

jest.mock('../../../app/utility/ai-assessment-generator', () => ({
  generateAssessment: jest.fn(async (prompt, options) => ({
    theme: 'Custom Assessment',
    assessment: {
      name: 'Generated Assessment',
      description: 'Test assessment from prompt',
      sections: [
        {
          title: 'Section 1',
          description: 'First section',
          questions: [
            { id: 'q1', text: 'Question 1', type: 'multiple-choice', options: ['A', 'B', 'C'] }
          ]
        },
        {
          title: 'Section 2',
          description: 'Second section',
          questions: [
            { id: 'q2', text: 'Question 2', type: 'likert', options: ['Low', 'Medium', 'High'] }
          ]
        }
      ],
      rubric: {
        scoringType: 'weighted',
        sections: {
          'Section 1': { weight: 0.5, levels: { low: {}, medium: {}, high: {} } },
          'Section 2': { weight: 0.5, levels: { low: {}, medium: {}, high: {} } }
        }
      }
    },
    generationTime: 1000,
  }))
}));

// Meter middleware hits live quota paths and returns 429/503 without mocks (#667)
jest.mock('../../../app/middleware/require-meter', () => {
  const passthrough = () => (req, res, next) => next();
  const mw = passthrough;
  mw.requireMeter = passthrough;
  mw.consumeMeterMiddleware = passthrough;
  mw.tenantFromReq = () => 'test-tenant';
  mw.principalFromReq = () => 'test-principal';
  return mw;
});

jest.mock('../../../app/services/usage-meter-service', () => ({
  recordUsageEvent: jest.fn(async () => ({ ok: true })),
  consumeMeter: jest.fn(async () => ({
    ok: true,
    decision: { allowed: true, softExceeded: false },
    event: { id: 'evt-test' },
  })),
  checkQuota: jest.fn(async () => ({ allowed: true, softExceeded: false })),
}));
describe('AI Generate Route — POST /generate-assessment', () => {
  let app;
  let generateAssessment;
  let logger;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Get mock references
    generateAssessment = require('../../../app/utility/ai-assessment-generator').generateAssessment;
    logger = require('../../../app/utility/logger').logger;

    // Create a fresh Express app for each test
    app = express();
    app.use(express.json());
    app.use('/api/ai', require('../../../app/routes/ai-generate'));
  });

  describe('POST /generate-assessment — happy path', () => {
    test('should accept valid request with all fields', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          assessmentType: 'maturity',
          context: { industry: 'technology', team_size: 50 },
          customPrompt: 'Create a comprehensive DevOps maturity assessment'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('schema');
      expect(response.body).toHaveProperty('metadata');
      expect(response.body).toHaveProperty('generatedAt');
    });

    test('should accept valid request with only customPrompt', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Create a security assessment for cloud infrastructure'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('schema');
      expect(response.body).toHaveProperty('metadata');
      expect(response.body).toHaveProperty('generatedAt');
    });

    test('should include valid schema structure in response', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          assessmentType: 'security',
          customPrompt: 'Generate a comprehensive security assessment'
        });

      expect(response.status).toBe(200);
      const { schema } = response.body;
      
      expect(schema).toHaveProperty('name');
      expect(schema).toHaveProperty('description');
      expect(schema).toHaveProperty('sections');
      expect(Array.isArray(schema.sections)).toBe(true);
      expect(schema.sections.length).toBeGreaterThan(0);
      
      schema.sections.forEach(section => {
        expect(section).toHaveProperty('title');
        expect(section).toHaveProperty('description');
        expect(section).toHaveProperty('questions');
        expect(Array.isArray(section.questions)).toBe(true);
      });
    });

    test('should include valid metadata in response', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          assessmentType: 'devops',
          context: { region: 'US-East' },
          customPrompt: 'Create a DevOps maturity assessment for our organization'
        });

      expect(response.status).toBe(200);
      const { metadata } = response.body;
      
      expect(metadata).toHaveProperty('assessmentType');
      expect(metadata).toHaveProperty('context');
      expect(metadata).toHaveProperty('generatedAt');
      expect(metadata).toHaveProperty('processingTimeMs');
      expect(typeof metadata.processingTimeMs).toBe('number');
      expect(metadata.processingTimeMs).toBeGreaterThanOrEqual(0);
    });

    test('should include generatedAt timestamp in response', async () => {
      const beforeTime = new Date().toISOString();
      
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Create a test assessment with timestamp'
        });

      const afterTime = new Date().toISOString();

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('generatedAt');
      
      const generatedAt = new Date(response.body.generatedAt);
      expect(generatedAt.getTime()).toBeGreaterThanOrEqual(new Date(beforeTime).getTime());
      expect(generatedAt.getTime()).toBeLessThanOrEqual(new Date(afterTime).getTime());
    });

    test('should preserve assessmentType in metadata', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          assessmentType: 'infrastructure',
          customPrompt: 'Create infrastructure assessment'
        });

      expect(response.status).toBe(200);
      expect(response.body.metadata.assessmentType).toBe('infrastructure');
    });

    test('should preserve context in metadata', async () => {
      const contextData = { industry: 'finance', employees: 1000, maturity: 'advanced' };
      
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          context: contextData,
          customPrompt: 'Assessment with context'
        });

      expect(response.status).toBe(200);
      expect(response.body.metadata.context).toEqual(contextData);
    });
  });

  describe('POST /generate-assessment — validation errors', () => {
    test('should reject missing customPrompt', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          assessmentType: 'test'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('customPrompt');
    });

    test('should reject empty customPrompt', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: ''
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should reject customPrompt shorter than 10 characters', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'short'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('at least 10 characters');
    });

    test('should reject customPrompt longer than 5000 characters', async () => {
      const longPrompt = 'a'.repeat(5001);
      
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: longPrompt
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('exceed 5000 characters');
    });

    test('should reject non-string customPrompt', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 12345
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should reject non-string assessmentType', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          assessmentType: 123,
          customPrompt: 'Create a valid assessment'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('assessmentType must be a string');
    });

    test('should reject non-object context', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          context: 'not an object',
          customPrompt: 'Create a valid assessment'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('context must be an object');
    });

    test('should accept whitespace-only customPrompt as empty', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: '   \n  \t  '
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /generate-assessment — error handling', () => {
    test('should handle service errors gracefully', async () => {
      generateAssessment.mockRejectedValueOnce(new Error('Service error'));
      
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'This will cause an error'
        });

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Failed to generate assessment schema');
    });

    test('should log errors appropriately', async () => {
      generateAssessment.mockRejectedValueOnce(new Error('Test error'));
      
      await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Test assessment prompt'
        });

      expect(logger.error).toHaveBeenCalled();
    });

    test('should include error details in development mode', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      generateAssessment.mockRejectedValueOnce(new Error('Specific error message'));
      
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Development error test'
        });

      expect(response.status).toBe(500);
      expect(response.body.details).toBeDefined();
      
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('POST /generate-assessment — schema validation', () => {
    test('should generate schema with required properties', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Create comprehensive assessment'
        });

      const { schema } = response.body;
      
      expect(schema).toHaveProperty('name');
      expect(schema).toHaveProperty('description');
      expect(schema).toHaveProperty('sections');
      expect(schema).toHaveProperty('rubric');
    });

    test('should generate sections with valid questions', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Create assessment with questions'
        });

      const { schema } = response.body;
      
      schema.sections.forEach(section => {
        expect(section.questions).toBeDefined();
        section.questions.forEach(question => {
          expect(question).toHaveProperty('id');
          expect(question).toHaveProperty('text');
          expect(question).toHaveProperty('type');
          expect(['likert', 'multiple-choice', 'text', 'checkbox']).toContain(question.type);
        });
      });
    });

    test('should include rubric with scoring configuration', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Assessment with rubric'
        });

      const { schema } = response.body;
      
      expect(schema.rubric).toHaveProperty('scoringType');
      expect(['sum', 'average', 'weighted']).toContain(schema.rubric.scoringType);
      expect(schema.rubric).toHaveProperty('sections');
    });
  });

  describe('POST /generate-assessment — service interaction', () => {
    test('should call generateAssessment with trimmed prompt', async () => {
      await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: '  Create assessment  '
        });

      expect(generateAssessment).toHaveBeenCalledWith('Create assessment', expect.any(Object));
    });

    test('should call generateAssessment with empty options object', async () => {
      await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Create assessment'
        });

      expect(generateAssessment).toHaveBeenCalledWith(expect.any(String), {});
    });

    test('should pass correct arguments to generateAssessment', async () => {
      const prompt = 'DevOps assessment for cloud infrastructure';
      
      await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          assessmentType: 'devops',
          context: { team: 'platform' },
          customPrompt: prompt
        });

      expect(generateAssessment).toHaveBeenCalledWith(prompt, {});
    });
  });

  describe('POST /generate-assessment — metadata accuracy', () => {
    test('should set processingTimeMs to current generation time', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Create assessment for timing test'
        });

      const { metadata } = response.body;
      expect(typeof metadata.processingTimeMs).toBe('number');
      expect(metadata.processingTimeMs).toBeGreaterThanOrEqual(0);
      expect(metadata.processingTimeMs).toBeLessThan(10000); // Should be quick
    });

    test('should handle missing assessmentType by using theme or custom', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Create assessment without type'
        });

      const { metadata } = response.body;
      expect(metadata).toHaveProperty('assessmentType');
      expect(metadata.assessmentType).toBeTruthy();
    });

    test('should handle null context as null in metadata', async () => {
      const response = await request(app)
        .post('/api/ai/generate-assessment')
        .send({
          customPrompt: 'Create assessment'
        });

      const { metadata } = response.body;
      expect(metadata.context).toBeNull();
    });
  });

  describe('POST /generate (legacy endpoint)', () => {
    test('should accept legacy /generate endpoint', async () => {
      const response = await request(app)
        .post('/api/ai/generate')
        .send({
          prompt: 'Create legacy assessment'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('assessment');
    });

    test('should validate prompt in legacy endpoint', async () => {
      const response = await request(app)
        .post('/api/ai/generate')
        .send({
          prompt: 'short'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should accept options parameter in legacy endpoint', async () => {
      const response = await request(app)
        .post('/api/ai/generate')
        .send({
          prompt: 'Create legacy assessment with options',
          options: { sectionCount: 3 }
        });

      expect(response.status).toBe(200);
    });
  });
});
