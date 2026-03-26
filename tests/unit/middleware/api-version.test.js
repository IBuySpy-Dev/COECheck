jest.mock('../../../app/utility/logger', () => ({
  logger: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

describe('API Version Middleware', () => {
  let apiVersion, req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    apiVersion = require('../../../app/middleware/api-version');

    req = {
      path: '/api/v1/assessments',
      originalUrl: '/api/v1/assessments',
      method: 'GET',
      query: {},
    };

    res = {
      status: jest.fn(function () { return res; }),
      json: jest.fn(function () { return res; }),
      set: jest.fn(),
      redirect: jest.fn(),
      send: jest.fn(),
    };

    next = jest.fn();
  });

  describe('versionHeader', () => {
    it('should set X-API-Version header on responses', () => {
      var middleware = apiVersion.versionHeader(1);
      middleware(req, res, next);

      expect(res.set).toHaveBeenCalledWith('X-API-Version', '1');
      expect(next).toHaveBeenCalled();
    });

    it('should set correct version number', () => {
      var middleware = apiVersion.versionHeader(2);
      middleware(req, res, next);

      expect(res.set).toHaveBeenCalledWith('X-API-Version', '2');
    });
  });

  describe('rejectUnsupportedVersions', () => {
    it('should call next() for supported version v1', () => {
      req.path = '/api/v1/assessments';
      var middleware = apiVersion.rejectUnsupportedVersions();
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should return 404 for unsupported version v99', () => {
      req.path = '/api/v99/assessments';
      var middleware = apiVersion.rejectUnsupportedVersions();
      middleware(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'API version not found',
          supportedVersions: ['v1'],
        })
      );
    });

    it('should return 404 for unsupported version v2', () => {
      req.path = '/api/v2/schema';
      var middleware = apiVersion.rejectUnsupportedVersions();
      middleware(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('v2'),
        })
      );
    });

    it('should call next() for non-versioned API paths', () => {
      req.path = '/api/assessments';
      var middleware = apiVersion.rejectUnsupportedVersions();
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should call next() for non-API paths', () => {
      req.path = '/test/msal-rbac';
      var middleware = apiVersion.rejectUnsupportedVersions();
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should handle /api/v1 without trailing path', () => {
      req.path = '/api/v1';
      var middleware = apiVersion.rejectUnsupportedVersions();
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });

  describe('backwardCompatibleRedirect', () => {
    it('should redirect GET /api/assessments to /api/v1/assessments with 302', () => {
      req.path = '/api/assessments';
      req.originalUrl = '/api/assessments';
      req.method = 'GET';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(res.redirect).toHaveBeenCalledWith(302, '/api/v1/assessments');
    });

    it('should redirect POST /api/assessments with 307 to preserve method', () => {
      req.path = '/api/assessments';
      req.originalUrl = '/api/assessments';
      req.method = 'POST';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(res.redirect).toHaveBeenCalledWith(307, '/api/v1/assessments');
    });

    it('should redirect PUT with 307', () => {
      req.path = '/api/assessment-types/123';
      req.originalUrl = '/api/assessment-types/123';
      req.method = 'PUT';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(res.redirect).toHaveBeenCalledWith(307, '/api/v1/assessment-types/123');
    });

    it('should redirect DELETE with 307', () => {
      req.path = '/api/assessments/abc';
      req.originalUrl = '/api/assessments/abc';
      req.method = 'DELETE';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(res.redirect).toHaveBeenCalledWith(307, '/api/v1/assessments/abc');
    });

    it('should redirect HEAD with 302', () => {
      req.path = '/api/assessments';
      req.originalUrl = '/api/assessments';
      req.method = 'HEAD';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(res.redirect).toHaveBeenCalledWith(302, '/api/v1/assessments');
    });

    it('should preserve query strings during redirect', () => {
      req.path = '/api/assessments';
      req.originalUrl = '/api/assessments?status=active&page=2';
      req.method = 'GET';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(res.redirect).toHaveBeenCalledWith(302, '/api/v1/assessments?status=active&page=2');
    });

    it('should NOT redirect versioned paths', () => {
      req.path = '/api/v1/assessments';
      req.originalUrl = '/api/v1/assessments';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.redirect).not.toHaveBeenCalled();
    });

    it('should NOT redirect non-API paths', () => {
      req.path = '/test/msal-rbac';
      req.originalUrl = '/test/msal-rbac';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.redirect).not.toHaveBeenCalled();
    });
  });

  describe('createVersionedRouter', () => {
    it('should return a router with version header middleware', () => {
      var router = apiVersion.createVersionedRouter(1);
      expect(router).toBeDefined();
      expect(typeof router.use).toBe('function');
      expect(typeof router.get).toBe('function');
      expect(typeof router.post).toBe('function');
    });
  });

  describe('backwardCompatibleRedirect — deprecation', () => {
    it('should set Deprecation response header on unversioned redirect', () => {
      req.path = '/api/assessments';
      req.originalUrl = '/api/assessments';
      req.method = 'GET';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(res.set).toHaveBeenCalledWith(
        'Deprecation',
        expect.stringContaining('version=unversioned')
      );
    });

    it('should log a deprecation warning via Winston logger', () => {
      const { logger } = require('../../../app/utility/logger');
      req.path = '/api/schema';
      req.originalUrl = '/api/schema?type=coecheck';
      req.method = 'GET';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Deprecated unversioned API call'),
        'GET',
        '/api/schema?type=coecheck'
      );
    });

    it('should NOT set Deprecation header on versioned paths', () => {
      req.path = '/api/v1/assessments';
      req.originalUrl = '/api/v1/assessments';
      var middleware = apiVersion.backwardCompatibleRedirect();
      middleware(req, res, next);

      expect(res.set).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalled();
    });
  });

  describe('version endpoint payload', () => {
    it('should return correct version metadata', () => {
      expect(apiVersion.CURRENT_VERSION).toBe(1);
      expect(apiVersion.SUPPORTED_VERSIONS).toEqual([1]);

      // Simulate what the route handler returns
      var payload = {
        version: apiVersion.CURRENT_VERSION,
        supported: apiVersion.SUPPORTED_VERSIONS,
        deprecated: [],
        latest: apiVersion.CURRENT_VERSION,
      };

      expect(payload).toEqual({
        version: 1,
        supported: [1],
        deprecated: [],
        latest: 1,
      });
    });
  });
});
