/**
 * Tests for AI assessment generator — mock and Azure OpenAI paths
 */

describe('ai-assessment-generator', () => {
  let generator;

  beforeEach(() => {
    jest.resetModules();
    // Default to mock mode
    delete process.env.USE_AI_FOUNDRY;
    delete process.env.AZURE_AI_ENDPOINT;
    delete process.env.AZURE_AI_DEPLOYMENT;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.resetModules();
    delete process.env.USE_AI_FOUNDRY;
    delete process.env.AZURE_AI_ENDPOINT;
    delete process.env.AZURE_AI_DEPLOYMENT;
  });

  // ── Theme detection ──────────────────────────────────────────────────────

  describe('detectTheme', () => {
    beforeEach(() => {
      generator = require('../../app/utility/ai-assessment-generator');
    });

    it('detects security theme', () => {
      expect(generator.detectTheme('Assess our cybersecurity posture')).toBe('security');
    });

    it('detects devops theme', () => {
      expect(generator.detectTheme('Evaluate CI/CD pipeline maturity')).toBe('devops');
    });

    it('detects cloud theme', () => {
      expect(generator.detectTheme('Azure cloud migration readiness')).toBe('cloud');
    });

    it('returns default for unknown prompts', () => {
      expect(generator.detectTheme('General team assessment')).toBe('default');
    });

    it('handles empty/null prompts', () => {
      expect(generator.detectTheme('')).toBe('default');
      expect(generator.detectTheme(null)).toBe('default');
    });
  });

  // ── Rubric level generation ──────────────────────────────────────────────

  describe('generateRubricLevels', () => {
    beforeEach(() => {
      generator = require('../../app/utility/ai-assessment-generator');
    });

    it('generates requested number of levels', () => {
      expect(generator.generateRubricLevels(3)).toHaveLength(3);
      expect(generator.generateRubricLevels(5)).toHaveLength(5);
    });

    it('caps at 5 levels', () => {
      expect(generator.generateRubricLevels(10)).toHaveLength(5);
    });

    it('each level has required properties', () => {
      const levels = generator.generateRubricLevels(4);
      levels.forEach((l, idx) => {
        expect(l).toHaveProperty('level', idx + 1);
        expect(l).toHaveProperty('label');
        expect(l).toHaveProperty('description');
      });
    });
  });

  // ── Mock assessment generation ───────────────────────────────────────────

  describe('buildMockAssessment', () => {
    beforeEach(() => {
      generator = require('../../app/utility/ai-assessment-generator');
    });

    it('builds assessment with default options', () => {
      const result = generator.buildMockAssessment('security assessment');
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('typeKey');
      expect(result).toHaveProperty('title', 'Security Posture Assessment');
      expect(result).toHaveProperty('sections');
      expect(result.sections.length).toBeGreaterThan(0);
    });

    it('respects sectionCount option', () => {
      const result = generator.buildMockAssessment('test', { sectionCount: 2 });
      expect(result.sections).toHaveLength(2);
    });

    it('respects questionsPerSection option', () => {
      const result = generator.buildMockAssessment('test', { questionsPerSection: 3 });
      result.sections.forEach(sec => {
        expect(sec.questions).toHaveLength(3);
      });
    });

    it('includes metadata with theme', () => {
      const result = generator.buildMockAssessment('devops pipeline');
      expect(result.metadata.theme).toBe('devops');
      expect(result.metadata.author).toBe('AI Generator');
    });

    it('generates unique IDs for sections and questions', () => {
      const result = generator.buildMockAssessment('test');
      const allIds = result.sections.flatMap(s => [s.id, ...s.questions.map(q => q.id)]);
      const uniqueIds = new Set(allIds);
      expect(uniqueIds.size).toBe(allIds.length);
    });
  });

  // ── User prompt building ─────────────────────────────────────────────────

  describe('buildUserPrompt', () => {
    beforeEach(() => {
      generator = require('../../app/utility/ai-assessment-generator');
    });

    it('builds basic prompt', () => {
      const result = generator.buildUserPrompt('security assessment', {});
      expect(result).toContain('security assessment');
    });

    it('includes section count when specified', () => {
      const result = generator.buildUserPrompt('test', { sectionCount: 4 });
      expect(result).toContain('4 sections');
    });

    it('includes questions per section when specified', () => {
      const result = generator.buildUserPrompt('test', { questionsPerSection: 3 });
      expect(result).toContain('3 questions');
    });

    it('includes rubric levels when specified', () => {
      const result = generator.buildUserPrompt('test', { rubricLevels: 5 });
      expect(result).toContain('5 rubric levels');
    });
  });

  // ── generateAssessment (mock mode) ───────────────────────────────────────

  describe('generateAssessment — mock mode', () => {
    beforeEach(() => {
      generator = require('../../app/utility/ai-assessment-generator');
    });

    it('returns mock result when USE_AI_FOUNDRY is not set', async () => {
      const result = await generator.generateAssessment('security assessment');
      expect(result.model).toBe('mock-generator');
      expect(result.assessment).toBeDefined();
      expect(result.generationTime).toBeGreaterThan(0);
      expect(result.tokensUsed).toBeGreaterThan(0);
      expect(result.theme).toBe('security');
    });

    it('returns mock result when USE_AI_FOUNDRY=true but no endpoint', async () => {
      process.env.USE_AI_FOUNDRY = 'true';
      // AZURE_AI_ENDPOINT not set
      generator = require('../../app/utility/ai-assessment-generator');
      const result = await generator.generateAssessment('test assessment');
      expect(result.model).toBe('mock-generator');
    });
  });

  // ── generateAssessment (AI mode) ─────────────────────────────────────────

  describe('generateAssessment — AI mode', () => {
    const mockAIResponse = {
      choices: [{
        message: {
          content: JSON.stringify({
            title: 'AI Security Assessment',
            description: 'AI-generated security assessment',
            sections: [{
              key: 'identity',
              title: 'Identity Management',
              description: 'IAM practices',
              weight: 1,
              questions: [{
                key: 'q1',
                text: 'How is MFA enforced?',
                description: '',
                weight: 1,
                rubricLevels: [
                  { level: 1, label: 'Initial', description: 'No MFA' },
                  { level: 2, label: 'Developing', description: 'Partial MFA' },
                  { level: 3, label: 'Defined', description: 'Org-wide MFA' },
                ],
              }],
            }],
          }),
        },
      }],
      usage: { total_tokens: 1500 },
    };

    it('calls Azure OpenAI when USE_AI_FOUNDRY=true and endpoint is set', async () => {
      const mockCreate = jest.fn().mockResolvedValue(mockAIResponse);

      jest.mock('@azure/openai', () => ({
        AzureOpenAI: jest.fn().mockImplementation(() => ({
          chat: { completions: { create: mockCreate } },
        })),
      }));
      jest.mock('@azure/identity', () => ({
        DefaultAzureCredential: jest.fn(),
        ManagedIdentityCredential: jest.fn(),
        AzureCliCredential: jest.fn(),
      }));

      process.env.USE_AI_FOUNDRY = 'true';
      process.env.AZURE_AI_ENDPOINT = 'https://test.openai.azure.com';
      process.env.AZURE_AI_DEPLOYMENT = 'gpt-4o';
      process.env.NODE_ENV = 'development';

      generator = require('../../app/utility/ai-assessment-generator');
      const result = await generator.generateAssessment('security assessment', { sectionCount: 3 });

      expect(result.model).toBe('gpt-4o');
      expect(result.assessment.title).toBe('AI Security Assessment');
      expect(result.assessment.sections).toHaveLength(1);
      expect(result.assessment.sections[0].questions[0].text).toBe('How is MFA enforced?');
      expect(result.tokensUsed).toBe(1500);
      expect(mockCreate).toHaveBeenCalledTimes(1);

      // Verify system prompt was passed
      const callArgs = mockCreate.mock.calls[0][0];
      expect(callArgs.messages[0].role).toBe('system');
      expect(callArgs.messages[1].role).toBe('user');
      expect(callArgs.messages[1].content).toContain('security assessment');
    });

    it('falls back to mock when AI call fails', async () => {
      const mockCreate = jest.fn().mockRejectedValue(new Error('Service unavailable'));

      jest.mock('@azure/openai', () => ({
        AzureOpenAI: jest.fn().mockImplementation(() => ({
          chat: { completions: { create: mockCreate } },
        })),
      }));
      jest.mock('@azure/identity', () => ({
        DefaultAzureCredential: jest.fn(),
        ManagedIdentityCredential: jest.fn(),
        AzureCliCredential: jest.fn(),
      }));

      process.env.USE_AI_FOUNDRY = 'true';
      process.env.AZURE_AI_ENDPOINT = 'https://test.openai.azure.com';
      process.env.NODE_ENV = 'development';

      generator = require('../../app/utility/ai-assessment-generator');
      const result = await generator.generateAssessment('security assessment');

      // Should fall back to mock
      expect(result.model).toBe('mock-generator');
      expect(result.assessment).toBeDefined();
    });

    it('falls back to mock when AI returns empty response', async () => {
      const mockCreate = jest.fn().mockResolvedValue({ choices: [] });

      jest.mock('@azure/openai', () => ({
        AzureOpenAI: jest.fn().mockImplementation(() => ({
          chat: { completions: { create: mockCreate } },
        })),
      }));
      jest.mock('@azure/identity', () => ({
        DefaultAzureCredential: jest.fn(),
        ManagedIdentityCredential: jest.fn(),
        AzureCliCredential: jest.fn(),
      }));

      process.env.USE_AI_FOUNDRY = 'true';
      process.env.AZURE_AI_ENDPOINT = 'https://test.openai.azure.com';
      process.env.NODE_ENV = 'development';

      generator = require('../../app/utility/ai-assessment-generator');
      const result = await generator.generateAssessment('test');

      expect(result.model).toBe('mock-generator');
    });

    it('enriches AI response with UUIDs and metadata', async () => {
      const mockCreate = jest.fn().mockResolvedValue(mockAIResponse);

      jest.mock('@azure/openai', () => ({
        AzureOpenAI: jest.fn().mockImplementation(() => ({
          chat: { completions: { create: mockCreate } },
        })),
      }));
      jest.mock('@azure/identity', () => ({
        DefaultAzureCredential: jest.fn(),
        ManagedIdentityCredential: jest.fn(),
        AzureCliCredential: jest.fn(),
      }));

      process.env.USE_AI_FOUNDRY = 'true';
      process.env.AZURE_AI_ENDPOINT = 'https://test.openai.azure.com';
      process.env.NODE_ENV = 'development';

      generator = require('../../app/utility/ai-assessment-generator');
      const result = await generator.generateAssessment('security test');

      const assessment = result.assessment;
      expect(assessment.id).toBeDefined();
      expect(assessment.typeKey).toMatch(/^ai-generated-/);
      expect(assessment.status).toBe('draft');
      expect(assessment.metadata.author).toContain('Azure OpenAI');
      expect(assessment.metadata.generatedFrom).toBe('security test');
      expect(assessment.sections[0].id).toBeDefined();
      expect(assessment.sections[0].questions[0].id).toBeDefined();
    });
  });

  // ── System prompt ────────────────────────────────────────────────────────

  describe('SYSTEM_PROMPT', () => {
    beforeEach(() => {
      generator = require('../../app/utility/ai-assessment-generator');
    });

    it('exists and contains key instructions', () => {
      expect(generator.SYSTEM_PROMPT).toContain('maturity assessment');
      expect(generator.SYSTEM_PROMPT).toContain('rubricLevels');
      expect(generator.SYSTEM_PROMPT).toContain('JSON');
    });
  });
});
