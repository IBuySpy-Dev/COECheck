/**
 * Tests for AI assessment generation route and mock service
 */

describe('ai-generate routes', () => {
  let router;
  let res, next;

  beforeEach(() => {
    jest.resetModules();
    process.env.NODE_ENV = 'development';

    router = require('../../../app/routes/ai-generate');

    res = {
      status: jest.fn(function (code) { this.statusCode = code; return this; }),
      json: jest.fn(function (data) { this.body = data; return this; }),
      statusCode: 200,
      body: null,
    };
    next = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.resetModules();
  });

  function findHandler(method, routePath) {
    for (const layer of router.stack) {
      if (layer.route) {
        const routeMethod = Object.keys(layer.route.methods)[0];
        if (routeMethod === method && layer.route.path === routePath) {
          const handlers = layer.route.stack.map(s => s.handle);
          return handlers[handlers.length - 1];
        }
      }
    }
    return null;
  }

  async function callRoute(method, routePath, reqOverrides = {}) {
    const handler = findHandler(method, routePath);
    if (!handler) {
      throw new Error(`Route ${method.toUpperCase()} ${routePath} not found in router`);
    }
    const fullReq = { params: {}, body: {}, query: {}, ...reqOverrides };
    await handler(fullReq, res, next);
    return { status: res.statusCode, body: res.body };
  }

  // ── POST /generate — validation ──────────────────────────────────────────

  describe('POST /generate — input validation', () => {
    it('should return 400 when prompt is missing', async () => {
      const result = await callRoute('post', '/generate', { body: {} });
      expect(res.statusCode).toBe(400);
      expect(result.body.error).toContain('prompt');
    });

    it('should return 400 when prompt is empty string', async () => {
      const result = await callRoute('post', '/generate', { body: { prompt: '   ' } });
      expect(res.statusCode).toBe(400);
      expect(result.body.error).toContain('prompt');
    });

    it('should return 400 when prompt is too short', async () => {
      const result = await callRoute('post', '/generate', { body: { prompt: 'short' } });
      expect(res.statusCode).toBe(400);
      expect(result.body.error).toContain('10 characters');
    });

    it('should return 400 when prompt exceeds 5000 characters', async () => {
      const longPrompt = 'x'.repeat(5001);
      const result = await callRoute('post', '/generate', { body: { prompt: longPrompt } });
      expect(res.statusCode).toBe(400);
      expect(result.body.error).toContain('5000');
    });

    it('should return 400 when sectionCount is out of range', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Create a security assessment for teams', options: { sectionCount: 20 } },
      });
      expect(res.statusCode).toBe(400);
      expect(result.body.error).toContain('sectionCount');
    });

    it('should return 400 when questionsPerSection is out of range', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Create a security assessment for teams', options: { questionsPerSection: 0 } },
      });
      expect(res.statusCode).toBe(400);
      expect(result.body.error).toContain('questionsPerSection');
    });

    it('should return 400 when rubricLevels is out of range', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Create a security assessment for teams', options: { rubricLevels: 1 } },
      });
      expect(res.statusCode).toBe(400);
      expect(result.body.error).toContain('rubricLevels');
    });
  });

  // ── POST /generate — successful generation ───────────────────────────────

  describe('POST /generate — successful responses', () => {
    it('should return 200 with valid assessment structure', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Create a comprehensive devops maturity assessment' },
      });
      expect(res.statusCode).toBe(200);
      expect(result.body.assessment).toBeDefined();
      expect(result.body.generationTime).toBeGreaterThan(0);
      expect(result.body.tokensUsed).toBeGreaterThan(0);
      expect(result.body.model).toBeDefined();
    });

    it('should return assessment with sections and questions', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Create a cloud adoption assessment for enterprise' },
      });
      const assessment = result.body.assessment;
      expect(assessment.sections).toBeDefined();
      expect(assessment.sections.length).toBeGreaterThanOrEqual(2);
      assessment.sections.forEach(section => {
        expect(section.title).toBeDefined();
        expect(section.questions).toBeDefined();
        expect(section.questions.length).toBeGreaterThanOrEqual(2);
        section.questions.forEach(q => {
          expect(q.text).toBeDefined();
          expect(q.rubricLevels).toBeDefined();
          expect(q.rubricLevels.length).toBeGreaterThanOrEqual(3);
        });
      });
    });

    it('should respect sectionCount option', async () => {
      const result = await callRoute('post', '/generate', {
        body: {
          prompt: 'Create a detailed security assessment for enterprise teams',
          options: { sectionCount: 5 },
        },
      });
      expect(result.body.assessment.sections.length).toBe(5);
    });

    it('should respect questionsPerSection option', async () => {
      const result = await callRoute('post', '/generate', {
        body: {
          prompt: 'Create a detailed devops assessment for engineering teams',
          options: { questionsPerSection: 2 },
        },
      });
      result.body.assessment.sections.forEach(section => {
        expect(section.questions.length).toBe(2);
      });
    });

    it('should respect rubricLevels option', async () => {
      const result = await callRoute('post', '/generate', {
        body: {
          prompt: 'Create a detailed cloud assessment for infrastructure teams',
          options: { rubricLevels: 3 },
        },
      });
      const firstQ = result.body.assessment.sections[0].questions[0];
      expect(firstQ.rubricLevels.length).toBe(3);
    });
  });

  // ── Prompt keyword detection ──────────────────────────────────────────────

  describe('prompt keyword detection', () => {
    it('should detect security theme from prompt', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Evaluate our security posture and vulnerability management' },
      });
      expect(result.body.theme).toBe('security');
      expect(result.body.assessment.title).toContain('Security');
    });

    it('should detect devops theme from prompt', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Assess our CI/CD pipeline and deployment automation practices' },
      });
      expect(result.body.theme).toBe('devops');
      expect(result.body.assessment.title).toContain('DevOps');
    });

    it('should detect cloud theme from prompt', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Evaluate our Azure cloud adoption strategy and readiness' },
      });
      expect(result.body.theme).toBe('cloud');
      expect(result.body.assessment.title).toContain('Cloud');
    });

    it('should fall back to default theme for generic prompts', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Create an assessment for our engineering practices and team quality' },
      });
      expect(result.body.theme).toBe('default');
      expect(result.body.assessment.title).toContain('Maturity');
    });
  });

  // ── Assessment structure completeness ─────────────────────────────────────

  describe('assessment structure completeness', () => {
    it('should include all required top-level fields', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Create a general engineering assessment for teams' },
      });
      const a = result.body.assessment;
      expect(a.id).toBeDefined();
      expect(a.typeKey).toBeDefined();
      expect(a.title).toBeDefined();
      expect(a.name).toBeDefined();
      expect(a.description).toBeDefined();
      expect(a.status).toBe('draft');
      expect(a.version).toBe('1.0.0');
      expect(a.isActive).toBe(false);
      expect(a.metadata).toBeDefined();
      expect(a.settings).toBeDefined();
      expect(a.sections).toBeDefined();
      expect(a.schemaDefinition).toBeDefined();
    });

    it('should have unique IDs for sections and questions', async () => {
      const result = await callRoute('post', '/generate', {
        body: { prompt: 'Create a comprehensive devops maturity assessment for teams' },
      });
      const ids = new Set();
      result.body.assessment.sections.forEach(s => {
        expect(ids.has(s.id)).toBe(false);
        ids.add(s.id);
        s.questions.forEach(q => {
          expect(ids.has(q.id)).toBe(false);
          ids.add(q.id);
        });
      });
    });
  });
});

// ── Unit tests for the generator module directly ────────────────────────────

describe('ai-assessment-generator module', () => {
  let generator;

  beforeEach(() => {
    jest.resetModules();
    generator = require('../../../app/utility/ai-assessment-generator');
  });

  afterEach(() => {
    jest.resetModules();
  });

  describe('detectTheme', () => {
    it('should detect security keywords', () => {
      expect(generator.detectTheme('compliance and vulnerability scanning')).toBe('security');
    });

    it('should detect devops keywords', () => {
      expect(generator.detectTheme('our CI/CD pipeline automation')).toBe('devops');
    });

    it('should detect cloud keywords', () => {
      expect(generator.detectTheme('migrate workloads to Azure')).toBe('cloud');
    });

    it('should return default for unrecognized prompts', () => {
      expect(generator.detectTheme('how do we improve our team')).toBe('default');
    });
  });

  describe('generateRubricLevels', () => {
    it('should return requested number of levels', () => {
      expect(generator.generateRubricLevels(3)).toHaveLength(3);
      expect(generator.generateRubricLevels(5)).toHaveLength(5);
    });

    it('should cap at 5 levels', () => {
      expect(generator.generateRubricLevels(10)).toHaveLength(5);
    });

    it('should have sequential level numbers', () => {
      const levels = generator.generateRubricLevels(4);
      levels.forEach((l, i) => expect(l.level).toBe(i + 1));
    });
  });

  describe('buildMockAssessment', () => {
    it('should create assessment matching options', () => {
      const a = generator.buildMockAssessment('security audit', { sectionCount: 4, questionsPerSection: 3, rubricLevels: 4 });
      expect(a.sections).toHaveLength(4);
      a.sections.forEach(s => {
        expect(s.questions).toHaveLength(3);
        s.questions.forEach(q => expect(q.rubricLevels).toHaveLength(4));
      });
    });

    it('should use default options when none provided', () => {
      const a = generator.buildMockAssessment('general assessment');
      expect(a.sections.length).toBeGreaterThanOrEqual(3);
      expect(a.sections[0].questions.length).toBeLessThanOrEqual(4);
    });
  });

  describe('generateAssessment (async)', () => {
    it('should return complete result object', async () => {
      const result = await generator.generateAssessment('Create security assessment');
      expect(result.assessment).toBeDefined();
      expect(result.generationTime).toBeGreaterThan(0);
      expect(result.tokensUsed).toBeGreaterThan(0);
      expect(result.model).toBe('mock-generator');
      expect(result.theme).toBe('security');
    });
  });
});
