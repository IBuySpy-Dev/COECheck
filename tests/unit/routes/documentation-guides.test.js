/**
 * Tests for documentation /guides and /getting-started endpoints.
 */

const path = require('path');
const fs = require('fs');

// Actual assessment-types directory for realistic test data
const typesDir = path.join(__dirname, '../../../app/config/assessment-types');
const gsPath = path.join(__dirname, '../../../app/config/assessment-common/help/getting-started.json');

describe('documentation guides routes', () => {
  let router;
  let res, next;

  beforeEach(() => {
    jest.resetModules();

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

  // ── GET /guides ─────────────────────────────────────────────────────

  describe('GET /guides', () => {
    it('should have a /guides route handler registered', () => {
      const handler = findHandler('get', '/guides');
      expect(handler).toBeDefined();
      expect(typeof handler).toBe('function');
    });

    it('should return an array of assessment type guides', async () => {
      const result = await callRoute('get', '/guides');
      expect(Array.isArray(result.body)).toBe(true);
      expect(result.body.length).toBeGreaterThan(0);
    });

    it('should return guide items with expected shape', async () => {
      const result = await callRoute('get', '/guides');
      result.body.forEach((guide) => {
        expect(guide).toHaveProperty('typeKey');
        expect(guide).toHaveProperty('title');
        expect(guide).toHaveProperty('description');
        expect(guide).toHaveProperty('categoryCount');
        expect(typeof guide.typeKey).toBe('string');
        expect(typeof guide.title).toBe('string');
        expect(typeof guide.categoryCount).toBe('number');
      });
    });

    it('should include known assessment types', async () => {
      const result = await callRoute('get', '/guides');
      const typeKeys = result.body.map(g => g.typeKey);
      expect(typeKeys).toContain('coecheck');
      expect(typeKeys).toContain('ghskills');
    });

    it('should return categoryCount > 0 for types with schemas', async () => {
      const result = await callRoute('get', '/guides');
      const coecheck = result.body.find(g => g.typeKey === 'coecheck');
      expect(coecheck).toBeDefined();
      expect(coecheck.categoryCount).toBeGreaterThan(0);
    });

    it('should return empty array when assessment-types dir is missing', async () => {
      jest.resetModules();

      jest.mock('fs', () => {
        const actual = jest.requireActual('fs');
        return {
          ...actual,
          existsSync: jest.fn((filePath) => {
            if (filePath.includes('assessment-types') && !filePath.includes('assessment-common')) return false;
            return actual.existsSync(filePath);
          }),
          readFileSync: actual.readFileSync,
          readdirSync: actual.readdirSync,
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
        l => l.route && l.route.path === '/guides' && l.route.methods.get
      );
      await handler.route.stack[handler.route.stack.length - 1].handle(
        { params: {}, body: {}, query: {} }, freshRes, jest.fn()
      );
      expect(freshRes.body).toEqual([]);
    });
  });

  // ── GET /getting-started ────────────────────────────────────────────

  describe('GET /getting-started', () => {
    it('should have a /getting-started route handler registered', () => {
      const handler = findHandler('get', '/getting-started');
      expect(handler).toBeDefined();
      expect(typeof handler).toBe('function');
    });

    it('should return an array of getting-started cards', async () => {
      const result = await callRoute('get', '/getting-started');
      expect(Array.isArray(result.body)).toBe(true);
      expect(result.body.length).toBeGreaterThanOrEqual(4);
    });

    it('should return cards with expected shape', async () => {
      const result = await callRoute('get', '/getting-started');
      result.body.forEach((card) => {
        expect(card).toHaveProperty('id');
        expect(card).toHaveProperty('title');
        expect(card).toHaveProperty('summary');
        expect(card).toHaveProperty('icon');
        expect(card).toHaveProperty('content');
        expect(typeof card.title).toBe('string');
        expect(typeof card.content).toBe('string');
        expect(card.content.length).toBeGreaterThan(0);
      });
    });

    it('should return empty array when getting-started.json is missing', async () => {
      jest.resetModules();

      jest.mock('fs', () => {
        const actual = jest.requireActual('fs');
        return {
          ...actual,
          existsSync: jest.fn((filePath) => {
            if (filePath.includes('getting-started.json')) return false;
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
        l => l.route && l.route.path === '/getting-started' && l.route.methods.get
      );
      await handler.route.stack[handler.route.stack.length - 1].handle(
        { params: {}, body: {}, query: {} }, freshRes, jest.fn()
      );
      expect(freshRes.body).toEqual([]);
    });
  });
});
