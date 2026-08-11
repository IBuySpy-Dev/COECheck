/**
 * Tests for documentation routes
 * Validates GET /help and GET /faqs endpoints.
 */

const path = require('path');

const mockFaqsData = [
  { id: 'what-is-nextrung', q: 'What is NextRung?', a: 'A maturity assessment platform.', order: 0 },
  { id: 'how-to-start', q: 'How do I start?', a: 'Click New Assessment.', order: 1 },
  { id: 'score-calc', q: 'How are scores calculated?', a: 'Normalized averages.', order: 2 },
];

describe('documentation routes', () => {
  let router;
  let res, next;

  beforeEach(() => {
    jest.resetModules();

    jest.mock('fs', () => {
      const actual = jest.requireActual('fs');
      return {
        ...actual,
        existsSync: jest.fn((filePath) => {
          if (filePath.includes('faqs.json')) return true;
          if (filePath.includes('docs')) return true;
          if (filePath.includes('help.md')) return true;
          return actual.existsSync(filePath);
        }),
        readFileSync: jest.fn((filePath, encoding) => {
          if (filePath.includes('faqs.json')) {
            return JSON.stringify(mockFaqsData);
          }
          if (filePath.includes('help.md')) {
            return '# Help\nWelcome to NextRung.';
          }
          return actual.readFileSync(filePath, encoding);
        }),
      };
    });

    jest.mock('axios');
    jest.mock('../../../app/utility/logger', () => ({
      logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
      withReq: jest.fn((_req, data) => data),
    }));

    router = require('../../../app/routes/documentation');

    res = {
      status: jest.fn(function (code) { this.statusCode = code; return this; }),
      json: jest.fn(function (data) { this.body = data; return this; }),
      send: jest.fn(function (data) { this.body = data; return this; }),
      setHeader: jest.fn(),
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
      throw new Error(`Route ${method.toUpperCase()} ${routePath} not found`);
    }
    const fullReq = { params: {}, body: {}, query: {}, ...reqOverrides };
    await handler(fullReq, res, next);
    return { status: res.statusCode, body: res.body };
  }

  // ── GET /help ─────────────────────────────────────────────────────────

  describe('GET /help', () => {
    it('should have a /help route handler registered', () => {
      const handler = findHandler('get', '/help');
      expect(handler).toBeDefined();
      expect(typeof handler).toBe('function');
    });

    it('should return 200 built-in help when no documentation sources are configured (#674)', async () => {
      jest.resetModules();

      jest.mock('fs', () => {
        const actual = jest.requireActual('fs');
        return {
          ...actual,
          existsSync: jest.fn(() => false),
          readdirSync: jest.fn(() => []),
          readFileSync: actual.readFileSync,
        };
      });
      jest.mock('axios');
      jest.mock('../../../app/utility/logger', () => ({
        logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
        withReq: jest.fn((_req, data) => data),
      }));

      // Remove DOCUMENTATION_URL to ensure no external source
      delete process.env.DOCUMENTATION_URL;

      const freshRouter = require('../../../app/routes/documentation');
      const freshRes = {
        status: jest.fn(function (code) { this.statusCode = code; return this; }),
        json: jest.fn(function (data) { this.body = data; return this; }),
        send: jest.fn(),
        setHeader: jest.fn(),
        statusCode: 200,
        body: null,
      };
      const handler = freshRouter.stack.find(
        l => l.route && l.route.path === '/help' && l.route.methods.get
      );
      await handler.route.stack[handler.route.stack.length - 1].handle(
        { params: {}, body: {}, query: {} }, freshRes, jest.fn()
      );
      expect(freshRes.statusCode).toBe(200);
      expect(freshRes.json).toHaveBeenCalled();
      expect(String(freshRes.body.content || '')).toMatch(/NextRung|Help|assessment/i);
      expect(freshRes.body.source).toBe('built-in help');
    });

    it('should return local help.md content as JSON when present', async () => {
      const result = await callRoute('get', '/help');
      expect(res.json).toHaveBeenCalled();
      expect(result.body).toEqual(
        expect.objectContaining({
          content: expect.any(String),
          source: expect.any(String),
        })
      );
      expect(String(result.body.content)).toMatch(/Help|NextRung/i);
    });
  });

  // ── GET /faqs ─────────────────────────────────────────────────────────

  describe('GET /faqs', () => {
    it('should return all FAQs sorted by order', async () => {
      const result = await callRoute('get', '/faqs');
      expect(res.json).toHaveBeenCalled();
      expect(result.body).toHaveLength(3);
      expect(result.body[0].id).toBe('what-is-nextrung');
      expect(result.body[1].id).toBe('how-to-start');
      expect(result.body[2].id).toBe('score-calc');
    });

    it('should return FAQs in ascending order', async () => {
      const result = await callRoute('get', '/faqs');
      for (let i = 1; i < result.body.length; i++) {
        expect(result.body[i].order).toBeGreaterThanOrEqual(result.body[i - 1].order);
      }
    });

    it('should return empty array when faqs.json does not exist', async () => {
      jest.resetModules();

      jest.mock('fs', () => {
        const actual = jest.requireActual('fs');
        return {
          ...actual,
          existsSync: jest.fn((filePath) => {
            if (filePath.includes('faqs.json')) return false;
            return actual.existsSync(filePath);
          }),
          readFileSync: actual.readFileSync,
        };
      });
      jest.mock('axios');
      jest.mock('../../../app/utility/logger', () => ({
        logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
        withReq: jest.fn((_req, data) => data),
      }));

      const freshRouter = require('../../../app/routes/documentation');
      const freshRes = {
        status: jest.fn(function (code) { this.statusCode = code; return this; }),
        json: jest.fn(function (data) { this.body = data; return this; }),
        send: jest.fn(),
        statusCode: 200,
        body: null,
      };
      const handler = freshRouter.stack.find(
        l => l.route && l.route.path === '/faqs' && l.route.methods.get
      );
      await handler.route.stack[handler.route.stack.length - 1].handle(
        { params: {}, body: {}, query: {} }, freshRes, jest.fn()
      );
      expect(freshRes.body).toEqual([]);
    });

    it('should return 500 when faqs.json contains invalid JSON', async () => {
      jest.resetModules();

      jest.mock('fs', () => {
        const actual = jest.requireActual('fs');
        return {
          ...actual,
          existsSync: jest.fn(() => true),
          readFileSync: jest.fn((filePath) => {
            if (filePath.includes('faqs.json')) return 'NOT VALID JSON';
            return actual.readFileSync(filePath);
          }),
        };
      });
      jest.mock('axios');
      jest.mock('../../../app/utility/logger', () => ({
        logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
        withReq: jest.fn((_req, data) => data),
      }));

      const freshRouter = require('../../../app/routes/documentation');
      const freshRes = {
        status: jest.fn(function (code) { this.statusCode = code; return this; }),
        json: jest.fn(function (data) { this.body = data; return this; }),
        send: jest.fn(),
        statusCode: 200,
        body: null,
      };
      const handler = freshRouter.stack.find(
        l => l.route && l.route.path === '/faqs' && l.route.methods.get
      );
      await handler.route.stack[handler.route.stack.length - 1].handle(
        { params: {}, body: {}, query: {} }, freshRes, jest.fn()
      );
      expect(freshRes.statusCode).toBe(500);
      expect(freshRes.body.error).toContain('Failed to load FAQs');
    });

    it('should return FAQ items with expected shape', async () => {
      const result = await callRoute('get', '/faqs');
      result.body.forEach((faq) => {
        expect(faq).toHaveProperty('id');
        expect(faq).toHaveProperty('q');
        expect(faq).toHaveProperty('a');
        expect(faq).toHaveProperty('order');
        expect(typeof faq.q).toBe('string');
        expect(typeof faq.a).toBe('string');
      });
    });
  });
});
