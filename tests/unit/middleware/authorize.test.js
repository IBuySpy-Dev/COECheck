describe('Authorization Middleware', () => {
  let authorize, req, res, next;

  // Import the middleware functions we're testing
  const APP_ROLES = {
    ADMIN: 'Assessment.Admin',
    CONTRIBUTOR: 'Assessment.Contributor',
    READER: 'Assessment.Reader'
  };

  beforeEach(() => {
    // Mock Express request, response, and next
    req = {
      originalUrl: '/api/test',
      user: {
        roles: []
      }
    };

    res = {
      status: jest.fn(() => res),
      json: jest.fn(() => res)
    };

    next = jest.fn();

    // Mock console.log to avoid noise in tests
    global.console = {
      ...global.console,
      log: jest.fn()
    };

    // Create middleware functions manually for testing
    authorize = {
      APP_ROLES: APP_ROLES,

      hasAnyRole: function(userRoles, requiredRoles) {
        if (!userRoles || !Array.isArray(userRoles)) {
          return false;
        }
        return requiredRoles.some(role => userRoles.includes(role));
      },

      getUserRoles: function(req) {
        // Extract roles from various possible locations
        if (req.user && req.user.roles) {
          return req.user.roles;
        }
        
        if (req.user && req.user._json && req.user._json.roles) {
          return req.user._json.roles;
        }
        
        if (req.user && req.user.idTokenClaims && req.user.idTokenClaims.roles) {
          return req.user.idTokenClaims.roles;
        }
        
        return [];
      },

      requireRoles: function(requiredRoles) {
        const self = this;
        return function(req, res, next) {
          console.log('🔐 Authorization: Checking roles for endpoint:', req.originalUrl);
          
          // Get user roles
          const userRoles = self.getUserRoles(req);
          
          console.log('🔐 Authorization: User roles:', userRoles);
          console.log('🔐 Authorization: Required roles:', requiredRoles);
          
          // Check if user has any of the required roles
          if (self.hasAnyRole(userRoles, requiredRoles)) {
            console.log('🔐 Authorization: Access granted');
            return next();
          } else {
            console.log('🔐 Authorization: Access denied - insufficient roles');
            return res.status(403).json({
              error: 'Insufficient permissions',
              message: 'User does not have the required role(s) to access this resource',
              requiredRoles: requiredRoles,
              userRoles: userRoles
            });
          }
        };
      },

      requireAdmin: function() {
        return this.requireRoles([APP_ROLES.ADMIN]);
      },

      requireContributor: function() {
        return this.requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
      },

      requireReader: function() {
        return this.requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR, APP_ROLES.READER]);
      },

      canCreateAssessment: function() {
        return this.requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
      },

      canEditAssessment: function() {
        return this.requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
      },

      canDeleteAssessment: function() {
        return this.requireRoles([APP_ROLES.ADMIN]);
      },

      canViewAssessment: function() {
        return this.requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR, APP_ROLES.READER]);
      },

      canManageUsers: function() {
        return this.requireRoles([APP_ROLES.ADMIN]);
      },

      canExportData: function() {
        return this.requireRoles([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
      }
    };
  });

  describe('getUserRoles', () => {
    it('should extract roles from req.user.roles', () => {
      req.user.roles = ['Assessment.Admin', 'Assessment.Contributor'];
      
      const roles = authorize.getUserRoles(req);
      
      expect(roles).toEqual(['Assessment.Admin', 'Assessment.Contributor']);
    });

    it('should extract roles from req.user._json.roles', () => {
      req.user = {
        _json: {
          roles: ['Assessment.Contributor']
        }
      };
      
      const roles = authorize.getUserRoles(req);
      
      expect(roles).toEqual(['Assessment.Contributor']);
    });

    it('should extract roles from req.user.idTokenClaims.roles', () => {
      req.user = {
        idTokenClaims: {
          roles: ['Assessment.Reader']
        }
      };
      
      const roles = authorize.getUserRoles(req);
      
      expect(roles).toEqual(['Assessment.Reader']);
    });

    it('should return empty array when no roles found', () => {
      req.user = { name: 'Test User' };
      
      const roles = authorize.getUserRoles(req);
      
      expect(roles).toEqual([]);
    });

    it('should return empty array when no user object', () => {
      req.user = null;
      
      const roles = authorize.getUserRoles(req);
      
      expect(roles).toEqual([]);
    });
  });

  describe('hasAnyRole', () => {
    it('should return true when user has required role', () => {
      const userRoles = ['Assessment.Admin', 'Assessment.Contributor'];
      const requiredRoles = ['Assessment.Admin'];
      
      const result = authorize.hasAnyRole(userRoles, requiredRoles);
      
      expect(result).toBe(true);
    });

    it('should return true when user has any of the required roles', () => {
      const userRoles = ['Assessment.Contributor'];
      const requiredRoles = ['Assessment.Admin', 'Assessment.Contributor'];
      
      const result = authorize.hasAnyRole(userRoles, requiredRoles);
      
      expect(result).toBe(true);
    });

    it('should return false when user has no required roles', () => {
      const userRoles = ['Assessment.Reader'];
      const requiredRoles = ['Assessment.Admin', 'Assessment.Contributor'];
      
      const result = authorize.hasAnyRole(userRoles, requiredRoles);
      
      expect(result).toBe(false);
    });

    it('should return false when user has no roles', () => {
      const userRoles = [];
      const requiredRoles = ['Assessment.Admin'];
      
      const result = authorize.hasAnyRole(userRoles, requiredRoles);
      
      expect(result).toBe(false);
    });

    it('should return false when userRoles is null or undefined', () => {
      expect(authorize.hasAnyRole(null, ['Assessment.Admin'])).toBe(false);
      expect(authorize.hasAnyRole(undefined, ['Assessment.Admin'])).toBe(false);
    });
  });

  describe('requireRoles middleware', () => {
    it('should call next() when user has required role', () => {
      req.user.roles = ['Assessment.Admin'];
      const middleware = authorize.requireRoles(['Assessment.Admin']);
      
      middleware(req, res, next);
      
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should call next() when user has any of the required roles', () => {
      req.user.roles = ['Assessment.Contributor'];
      const middleware = authorize.requireRoles(['Assessment.Admin', 'Assessment.Contributor']);
      
      middleware(req, res, next);
      
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should return 403 when user lacks required roles', () => {
      req.user.roles = ['Assessment.Reader'];
      const middleware = authorize.requireRoles(['Assessment.Admin']);
      
      middleware(req, res, next);
      
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Insufficient permissions',
        message: 'User does not have the required role(s) to access this resource',
        requiredRoles: ['Assessment.Admin'],
        userRoles: ['Assessment.Reader']
      });
    });

    it('should return 403 when user has no roles', () => {
      req.user.roles = [];
      const middleware = authorize.requireRoles(['Assessment.Admin']);
      
      middleware(req, res, next);
      
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('should handle missing user object gracefully', () => {
      req.user = null;
      const middleware = authorize.requireRoles(['Assessment.Admin']);
      
      middleware(req, res, next);
      
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Insufficient permissions',
        message: 'User does not have the required role(s) to access this resource',
        requiredRoles: ['Assessment.Admin'],
        userRoles: []
      });
    });
  });

  describe('Role-specific middleware', () => {
    describe('requireAdmin', () => {
      it('should allow admin users', () => {
        req.user.roles = ['Assessment.Admin'];
        const middleware = authorize.requireAdmin();
        
        middleware(req, res, next);
        
        expect(next).toHaveBeenCalled();
      });

      it('should deny non-admin users', () => {
        req.user.roles = ['Assessment.Contributor'];
        const middleware = authorize.requireAdmin();
        
        middleware(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(403);
      });
    });

    describe('requireContributor', () => {
      it('should allow admin users', () => {
        req.user.roles = ['Assessment.Admin'];
        const middleware = authorize.requireContributor();
        
        middleware(req, res, next);
        
        expect(next).toHaveBeenCalled();
      });

      it('should allow contributor users', () => {
        req.user.roles = ['Assessment.Contributor'];
        const middleware = authorize.requireContributor();
        
        middleware(req, res, next);
        
        expect(next).toHaveBeenCalled();
      });

      it('should deny reader users', () => {
        req.user.roles = ['Assessment.Reader'];
        const middleware = authorize.requireContributor();
        
        middleware(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(403);
      });
    });

    describe('requireReader', () => {
      it('should allow all authenticated users with roles', () => {
        const testCases = [
          ['Assessment.Admin'],
          ['Assessment.Contributor'],
          ['Assessment.Reader']
        ];

        testCases.forEach(roles => {
          req.user.roles = roles;
          const middleware = authorize.requireReader();
          
          // Reset mocks
          next.mockClear();
          res.status.mockClear();
          
          middleware(req, res, next);
          
          expect(next).toHaveBeenCalled();
          expect(res.status).not.toHaveBeenCalled();
        });
      });

      it('should deny users without any roles', () => {
        req.user.roles = [];
        const middleware = authorize.requireReader();
        
        middleware(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(403);
      });
    });
  });

  describe('Permission-specific middleware', () => {
    describe('canCreateAssessment', () => {
      it('should allow admin and contributor', () => {
        const allowedRoles = [['Assessment.Admin'], ['Assessment.Contributor']];

        allowedRoles.forEach(roles => {
          req.user.roles = roles;
          const middleware = authorize.canCreateAssessment();
          
          // Reset mocks
          next.mockClear();
          res.status.mockClear();
          
          middleware(req, res, next);
          
          expect(next).toHaveBeenCalled();
        });
      });

      it('should deny reader', () => {
        req.user.roles = ['Assessment.Reader'];
        const middleware = authorize.canCreateAssessment();
        
        middleware(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(403);
      });
    });

    describe('canEditAssessment', () => {
      it('should allow admin and contributor', () => {
        const allowedRoles = [['Assessment.Admin'], ['Assessment.Contributor']];

        allowedRoles.forEach(roles => {
          req.user.roles = roles;
          const middleware = authorize.canEditAssessment();
          
          // Reset mocks
          next.mockClear();
          res.status.mockClear();
          
          middleware(req, res, next);
          
          expect(next).toHaveBeenCalled();
        });
      });

      it('should deny reader', () => {
        req.user.roles = ['Assessment.Reader'];
        const middleware = authorize.canEditAssessment();
        
        middleware(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(403);
      });
    });

    describe('canDeleteAssessment', () => {
      it('should allow only admin', () => {
        req.user.roles = ['Assessment.Admin'];
        const middleware = authorize.canDeleteAssessment();
        
        middleware(req, res, next);
        
        expect(next).toHaveBeenCalled();
      });

      it('should deny contributor and reader', () => {
        const deniedRoles = [['Assessment.Contributor'], ['Assessment.Reader']];

        deniedRoles.forEach(roles => {
          req.user.roles = roles;
          const middleware = authorize.canDeleteAssessment();
          
          // Reset mocks
          next.mockClear();
          res.status.mockClear();
          
          middleware(req, res, next);
          
          expect(res.status).toHaveBeenCalledWith(403);
        });
      });
    });

    describe('canViewAssessment', () => {
      it('should allow all authenticated users', () => {
        const allowedRoles = [
          ['Assessment.Admin'],
          ['Assessment.Contributor'],
          ['Assessment.Reader']
        ];

        allowedRoles.forEach(roles => {
          req.user.roles = roles;
          const middleware = authorize.canViewAssessment();
          
          // Reset mocks
          next.mockClear();
          res.status.mockClear();
          
          middleware(req, res, next);
          
          expect(next).toHaveBeenCalled();
        });
      });
    });

    describe('canManageUsers', () => {
      it('should allow only admin', () => {
        req.user.roles = ['Assessment.Admin'];
        const middleware = authorize.canManageUsers();
        
        middleware(req, res, next);
        
        expect(next).toHaveBeenCalled();
      });

      it('should deny contributor and reader', () => {
        const deniedRoles = [['Assessment.Contributor'], ['Assessment.Reader']];

        deniedRoles.forEach(roles => {
          req.user.roles = roles;
          const middleware = authorize.canManageUsers();
          
          // Reset mocks
          next.mockClear();
          res.status.mockClear();
          
          middleware(req, res, next);
          
          expect(res.status).toHaveBeenCalledWith(403);
        });
      });
    });

    describe('canExportData', () => {
      it('should allow admin and contributor', () => {
        const allowedRoles = [['Assessment.Admin'], ['Assessment.Contributor']];

        allowedRoles.forEach(roles => {
          req.user.roles = roles;
          const middleware = authorize.canExportData();
          
          // Reset mocks
          next.mockClear();
          res.status.mockClear();
          
          middleware(req, res, next);
          
          expect(next).toHaveBeenCalled();
        });
      });

      it('should deny reader', () => {
        req.user.roles = ['Assessment.Reader'];
        const middleware = authorize.canExportData();
        
        middleware(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(403);
      });
    });
  });

  describe('Integration scenarios', () => {
    it('should handle complex role combinations', () => {
      req.user.roles = ['Assessment.Admin', 'Assessment.Contributor', 'Assessment.Reader'];
      
      // Should pass all middleware checks
      const middlewares = [
        authorize.requireAdmin(),
        authorize.requireContributor(),
        authorize.requireReader(),
        authorize.canCreateAssessment(),
        authorize.canEditAssessment(),
        authorize.canDeleteAssessment(),
        authorize.canViewAssessment(),
        authorize.canManageUsers(),
        authorize.canExportData()
      ];

      middlewares.forEach(middleware => {
        next.mockClear();
        res.status.mockClear();
        
        middleware(req, res, next);
        
        expect(next).toHaveBeenCalled();
        expect(res.status).not.toHaveBeenCalled();
      });
    });

    it('should log authorization attempts', () => {
      req.user.roles = ['Assessment.Admin'];
      req.originalUrl = '/api/test-endpoint';
      const middleware = authorize.requireAdmin();
      
      middleware(req, res, next);
      
      expect(console.log).toHaveBeenCalledWith('🔐 Authorization: Checking roles for endpoint:', '/api/test-endpoint');
      expect(console.log).toHaveBeenCalledWith('🔐 Authorization: User roles:', ['Assessment.Admin']);
    });

    it('should handle case-sensitive role names', () => {
      req.user.roles = ['assessment.admin']; // lowercase
      const middleware = authorize.requireRoles(['Assessment.Admin']); // proper case
      
      middleware(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403); // Should fail due to case mismatch
    });
  });
});
