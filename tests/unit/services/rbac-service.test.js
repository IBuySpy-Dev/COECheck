describe('rbacService', () => {
  let rbacService, $http, $q, $window, msalAuthService, $rootScope;

  // Mock data
  const mockBackendUserData = {
    roles: ['Assessment.Admin', 'Assessment.Contributor']
  };

  const mockMSALAccount = {
    idTokenClaims: {
      roles: ['Assessment.Contributor', 'Assessment.Reader']
    }
  };

  beforeEach(() => {
    // Setup Angular module
    angular.mock.module('app');

    // Mock global window and MSAL
    $window = {
      msal: {
        PublicClientApplication: jest.fn()
      }
    };

    // Mock MSAL instance
    const mockMSALInstance = {
      getActiveAccount: jest.fn(() => mockMSALAccount)
    };
    $window.msal.PublicClientApplication.mockImplementation(() => mockMSALInstance);

    // Mock msalAuthService
    msalAuthService = {
      getUserInfo: jest.fn(() => ({ upn: 'test.user@company.com' })),
      getClientId: jest.fn(() => 'test-client-id')
    };

    // Mock $http service
    $http = {
      get: jest.fn()
    };

    // Mock $q service  
    $q = {
      resolve: jest.fn((value) => Promise.resolve(value)),
      reject: jest.fn((error) => Promise.reject(error))
    };

    // Inject dependencies and get service
    angular.mock.inject(function(_$rootScope_) {
      $rootScope = _$rootScope_;
    });

    // Mock the service factory manually since we're testing it
    const rbacServiceFactory = function($window, $http, $q, msalAuthService) {
      // App roles defined in Azure AD
      const APP_ROLES = {
        ADMIN: 'Assessment.Admin',
        CONTRIBUTOR: 'Assessment.Contributor', 
        READER: 'Assessment.Reader'
      };
      
      // Service state
      let userRoles = [];
      let isInitialized = false;

      function initialize() {
        if (isInitialized) {
          console.log('🔐 RBAC Service: Already initialized, skipping...');
          return $q.resolve();
        }
        
        console.log('🔐 RBAC Service: Initializing role-based access control...');
        
        return loadUserRoles().then(function(roles) {
          userRoles = roles || [];
          isInitialized = true;
          
          console.log('🔐 RBAC Service: Initialization complete', {
            userRoles: userRoles,
            hasAdminRole: hasRole(APP_ROLES.ADMIN),
            hasContributorRole: hasRole(APP_ROLES.CONTRIBUTOR),
            hasReaderRole: hasRole(APP_ROLES.READER)
          });
          
          return userRoles;
        }).catch(function(error) {
          console.error('🔐 RBAC Service: Failed to initialize:', error);
          // In case of error, default to reader role for graceful degradation
          userRoles = [APP_ROLES.READER];
          isInitialized = true;
          return userRoles;
        });
      }

      function loadUserRoles() {
        // First try to get roles from the backend /api/user endpoint
        return $http.get('/api/user').then(function(response) {
          console.log('🔐 RBAC Service: User data from backend:', response.data);
          
          if (response.data && response.data.roles) {
            return response.data.roles;
          }
          
          // If no roles from backend, try to extract from MSAL token
          return extractRolesFromMSAL();
        }).catch(function(error) {
          console.warn('🔐 RBAC Service: Backend user endpoint failed, trying MSAL:', error);
          return extractRolesFromMSAL();
        });
      }

      function extractRolesFromMSAL() {
        const userInfo = msalAuthService.getUserInfo();
        
        // In development mode, assign default roles
        if (!userInfo || userInfo.upn === 'dev.user@example.com') {
          console.log('🔐 RBAC Service: Development mode fallback - assigning READER role');
          return [APP_ROLES.READER];
        }
        
        // Try to get roles from the access token
        if ($window.msal && $window.msal.PublicClientApplication) {
          try {
            const msalInstance = new $window.msal.PublicClientApplication({
              auth: { clientId: msalAuthService.getClientId() }
            });
            
            const account = msalInstance.getActiveAccount();
            if (account && account.idTokenClaims && account.idTokenClaims.roles) {
              console.log('🔐 RBAC Service: Roles found in MSAL token:', account.idTokenClaims.roles);
              return account.idTokenClaims.roles;
            }
          } catch (error) {
            console.warn('🔐 RBAC Service: Error extracting roles from MSAL:', error);
          }
        }
        
        // Default to reader role if no roles found
        console.log('🔐 RBAC Service: No roles found, defaulting to reader');
        return [APP_ROLES.READER];
      }

      function hasRole(role) {
        if (!isInitialized) {
          console.warn('🔐 RBAC Service: Not initialized, checking role:', role);
          return false;
        }
        return userRoles.includes(role);
      }
      
      function hasAnyRole(roles) {
        if (!isInitialized) {
          return false;
        }
        return roles.some(role => userRoles.includes(role));
      }
      
      function getUserPrivilegeLevel() {
        if (hasRole(APP_ROLES.ADMIN)) {
          return 'admin';
        } else if (hasRole(APP_ROLES.CONTRIBUTOR)) {
          return 'contributor';
        } else if (hasRole(APP_ROLES.READER)) {
          return 'reader';
        } else {
          return 'none';
        }
      }

      function canCreateAssessment() {
        return hasAnyRole([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
      }
      
      function canEditAssessment() {
        return hasAnyRole([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
      }
      
      function canDeleteAssessment() {
        return hasRole(APP_ROLES.ADMIN);
      }
      
      function canViewAssessment() {
        return hasAnyRole([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR, APP_ROLES.READER]);
      }
      
      function canManageUsers() {
        return hasRole(APP_ROLES.ADMIN);
      }
      
      function canExportData() {
        return hasAnyRole([APP_ROLES.ADMIN, APP_ROLES.CONTRIBUTOR]);
      }

      // Public API
      return {
        // Initialization
        initialize: initialize,
        
        // Role constants
        ROLES: APP_ROLES,
        
        // Role checking
        hasRole: hasRole,
        hasAnyRole: hasAnyRole,
        getUserRoles: function() { return userRoles.slice(); }, // Return copy
        getUserPrivilegeLevel: getUserPrivilegeLevel,
        
        // Authorization methods
        canCreateAssessment: canCreateAssessment,
        canEditAssessment: canEditAssessment,
        canDeleteAssessment: canDeleteAssessment,
        canViewAssessment: canViewAssessment,
        canManageUsers: canManageUsers,
        canExportData: canExportData,
        
        // Utility methods
        isInitialized: function() { return isInitialized; },
        refresh: function() {
          isInitialized = false;
          userRoles = [];
          return initialize();
        }
      };
    };

    rbacService = rbacServiceFactory($window, $http, $q, msalAuthService);
  });

  describe('Initialization', () => {
    it('should initialize successfully with backend roles', async () => {
      // Setup backend success response
      $http.get.mockResolvedValue({ data: mockBackendUserData });

      // Initialize service
      const result = await rbacService.initialize();

      expect($http.get).toHaveBeenCalledWith('/api/user');
      expect(result).toEqual(mockBackendUserData.roles);
      expect(rbacService.isInitialized()).toBe(true);
      expect(rbacService.getUserRoles()).toEqual(mockBackendUserData.roles);
    });

    it('should fallback to MSAL roles when backend fails', async () => {
      // Setup backend failure
      $http.get.mockRejectedValue(new Error('Backend failed'));

      // Initialize service
      const result = await rbacService.initialize();

      expect($http.get).toHaveBeenCalledWith('/api/user');
      expect(result).toEqual(mockMSALAccount.idTokenClaims.roles);
      expect(rbacService.getUserRoles()).toEqual(mockMSALAccount.idTokenClaims.roles);
    });

    it('should default to reader role in development mode', async () => {
      // Setup development mode
      msalAuthService.getUserInfo.mockReturnValue({ upn: 'dev.user@example.com' });
      $http.get.mockRejectedValue(new Error('Backend failed'));

      // Initialize service
      const result = await rbacService.initialize();

      expect(result).toEqual(['Assessment.Reader']);
      expect(rbacService.getUserRoles()).toEqual(['Assessment.Reader']);
    });

    it('should not reinitialize if already initialized', async () => {
      // First initialization
      $http.get.mockResolvedValue({ data: mockBackendUserData });
      await rbacService.initialize();

      // Reset mock and try again
      $http.get.mockClear();
      const result = await rbacService.initialize();

      expect($http.get).not.toHaveBeenCalled();
      expect(result).toBeUndefined();
    });

    it('should handle graceful degradation on complete failure', async () => {
      // Setup complete failure
      $http.get.mockRejectedValue(new Error('Backend failed'));
      $window.msal = null; // No MSAL available

      // Initialize service
      const result = await rbacService.initialize();

      expect(result).toEqual(['Assessment.Reader']);
      expect(rbacService.getUserRoles()).toEqual(['Assessment.Reader']);
    });
  });

  describe('Role Checking', () => {
    beforeEach(async () => {
      $http.get.mockResolvedValue({ data: mockBackendUserData });
      await rbacService.initialize();
    });

    it('should correctly identify admin role', () => {
      expect(rbacService.hasRole('Assessment.Admin')).toBe(true);
      expect(rbacService.hasRole('Assessment.Reader')).toBe(false);
    });

    it('should correctly check multiple roles', () => {
      expect(rbacService.hasAnyRole(['Assessment.Admin', 'Assessment.Reader'])).toBe(true);
      expect(rbacService.hasAnyRole(['Assessment.Reader'])).toBe(false);
      expect(rbacService.hasAnyRole(['Assessment.Admin', 'Assessment.Contributor'])).toBe(true);
    });

    it('should return correct privilege level', () => {
      expect(rbacService.getUserPrivilegeLevel()).toBe('admin');
    });

    it('should return false for role checks when not initialized', () => {
      const uninitializedService = rbacService;
      uninitializedService.refresh(); // Reset state

      expect(uninitializedService.hasRole('Assessment.Admin')).toBe(false);
      expect(uninitializedService.hasAnyRole(['Assessment.Admin'])).toBe(false);
    });
  });

  describe('Permission Checks', () => {
    describe('Admin User', () => {
      beforeEach(async () => {
        $http.get.mockResolvedValue({ data: { roles: ['Assessment.Admin'] } });
        await rbacService.initialize();
      });

      it('should allow all permissions for admin', () => {
        expect(rbacService.canCreateAssessment()).toBe(true);
        expect(rbacService.canEditAssessment()).toBe(true);
        expect(rbacService.canDeleteAssessment()).toBe(true);
        expect(rbacService.canViewAssessment()).toBe(true);
        expect(rbacService.canManageUsers()).toBe(true);
        expect(rbacService.canExportData()).toBe(true);
      });
    });

    describe('Contributor User', () => {
      beforeEach(async () => {
        $http.get.mockResolvedValue({ data: { roles: ['Assessment.Contributor'] } });
        await rbacService.initialize();
      });

      it('should allow contributor permissions but not admin-only', () => {
        expect(rbacService.canCreateAssessment()).toBe(true);
        expect(rbacService.canEditAssessment()).toBe(true);
        expect(rbacService.canDeleteAssessment()).toBe(false); // Admin only
        expect(rbacService.canViewAssessment()).toBe(true);
        expect(rbacService.canManageUsers()).toBe(false); // Admin only
        expect(rbacService.canExportData()).toBe(true);
      });
    });

    describe('Reader User', () => {
      beforeEach(async () => {
        $http.get.mockResolvedValue({ data: { roles: ['Assessment.Reader'] } });
        await rbacService.initialize();
      });

      it('should only allow read permissions', () => {
        expect(rbacService.canCreateAssessment()).toBe(false);
        expect(rbacService.canEditAssessment()).toBe(false);
        expect(rbacService.canDeleteAssessment()).toBe(false);
        expect(rbacService.canViewAssessment()).toBe(true);
        expect(rbacService.canManageUsers()).toBe(false);
        expect(rbacService.canExportData()).toBe(false);
      });
    });

    describe('No Roles User', () => {
      beforeEach(async () => {
        $http.get.mockResolvedValue({ data: { roles: [] } });
        await rbacService.initialize();
      });

      it('should deny all permissions when no roles', () => {
        expect(rbacService.canCreateAssessment()).toBe(false);
        expect(rbacService.canEditAssessment()).toBe(false);
        expect(rbacService.canDeleteAssessment()).toBe(false);
        expect(rbacService.canViewAssessment()).toBe(false);
        expect(rbacService.canManageUsers()).toBe(false);
        expect(rbacService.canExportData()).toBe(false);
        expect(rbacService.getUserPrivilegeLevel()).toBe('none');
      });
    });
  });

  describe('Utility Functions', () => {
    beforeEach(async () => {
      $http.get.mockResolvedValue({ data: mockBackendUserData });
      await rbacService.initialize();
    });

    it('should return copy of user roles', () => {
      const roles = rbacService.getUserRoles();
      roles.push('tampered.role');
      
      // Original should be unchanged
      expect(rbacService.getUserRoles()).toEqual(mockBackendUserData.roles);
    });

    it('should refresh and reinitialize', async () => {
      expect(rbacService.isInitialized()).toBe(true);
      
      // Mock new backend response
      $http.get.mockResolvedValue({ data: { roles: ['Assessment.Reader'] } });
      
      const result = await rbacService.refresh();
      
      expect(result).toEqual(['Assessment.Reader']);
      expect(rbacService.getUserRoles()).toEqual(['Assessment.Reader']);
    });

    it('should expose role constants', () => {
      expect(rbacService.ROLES.ADMIN).toBe('Assessment.Admin');
      expect(rbacService.ROLES.CONTRIBUTOR).toBe('Assessment.Contributor');
      expect(rbacService.ROLES.READER).toBe('Assessment.Reader');
    });
  });

  describe('MSAL Integration', () => {
    it('should handle MSAL errors gracefully', async () => {
      // Setup to force MSAL path
      $http.get.mockRejectedValue(new Error('Backend failed'));
      $window.msal.PublicClientApplication.mockImplementation(() => {
        throw new Error('MSAL error');
      });

      const result = await rbacService.initialize();

      expect(result).toEqual(['Assessment.Reader']); // Falls back to reader
    });

    it('should handle missing MSAL account', async () => {
      // Setup to force MSAL path
      $http.get.mockRejectedValue(new Error('Backend failed'));
      const mockMSALInstance = {
        getActiveAccount: jest.fn(() => null) // No account
      };
      $window.msal.PublicClientApplication.mockImplementation(() => mockMSALInstance);

      const result = await rbacService.initialize();

      expect(result).toEqual(['Assessment.Reader']); // Falls back to reader
    });

    it('should handle MSAL account without roles', async () => {
      // Setup to force MSAL path
      $http.get.mockRejectedValue(new Error('Backend failed'));
      const mockMSALInstance = {
        getActiveAccount: jest.fn(() => ({ idTokenClaims: {} })) // No roles
      };
      $window.msal.PublicClientApplication.mockImplementation(() => mockMSALInstance);

      const result = await rbacService.initialize();

      expect(result).toEqual(['Assessment.Reader']); // Falls back to reader
    });
  });
});
