(function () {
  'use strict';

  angular
    .module('app')
    .controller('SidebarController', SidebarController);

  SidebarController.$inject = [
    '$scope',
    '$rootScope', 
    '$http',
    '$q',
    '$location',
    '$window',
    'rbacService',
    'msalAuthService'
  ];

  function SidebarController(
    $scope,
    $rootScope,
    $http,
    $q,
    $location,
    $window,
    rbacService,
    msalAuthService
  ) {
    console.log('🚀 SidebarController: INITIALIZED');

    // Initialize scope variables
    $scope.ui = {};
    $scope.loading = true;
    $scope.userInfo = null;
    $scope.rbac = {};
    $scope.isDevelopment = false;
    $scope.mockUsers = [];
    $scope.sidebarOpen = $window.localStorage.getItem('sidebarOpen') !== 'false'; // Persist state
    $scope.isReportsView = false;

    // Initialize controller
    activate();

    function activate() {
      console.log('🚀 SidebarController: Activating...');
      console.log('🚀 SidebarController: Initial sidebar state:', $scope.sidebarOpen);
      
      // Broadcast initial state to sync all controllers
      $rootScope.$broadcast('sidebarStateChanged', $scope.sidebarOpen);
      
      // Initialize CSS classes based on current sidebar state
      initializeCSSClasses();
      
      fetchUiDefinition();
      checkDevelopmentMode();
      loadMockUsers();
      loadUserInfo();
      
      // Initialize RBAC
      rbacService.initialize()
        .then(function() {
          $scope.rbac = {
            canManageUsers: rbacService.canManageUsers(),
            canDeleteAssessment: rbacService.canDeleteAssessment(),
            canCreateAssessment: rbacService.canCreateAssessment(),
            canEditAssessment: rbacService.canEditAssessment(),
            canExportData: rbacService.canExportData(),
            canViewAssessment: rbacService.canViewAssessment(),
            userRoles: rbacService.getUserRoles(),
            privilegeLevel: rbacService.getUserPrivilegeLevel()
          };
          
          console.log('🔐 SidebarController: RBAC permissions set:', $scope.rbac);
          initUserInfo();
        })
        .catch(function(error) {
          console.error('🔐 SidebarController: RBAC initialization failed:', error);
          initUserInfo();
        });
    }

    // Navigation active state detection
    $scope.isActive = function(path) {
      var currentPath = $location.path();
      if (path === '/' && currentPath === '') {
        return true;
      }
      return currentPath === path || currentPath.indexOf(path + '/') === 0;
    };

    // Mobile sidebar controls with CSS class management
    $scope.openSidebar = function() {
      $scope.sidebarOpen = true;
      // Persist state in localStorage
      $window.localStorage.setItem('sidebarOpen', 'true');
      $rootScope.$broadcast('sidebarStateChanged', true);
      // Update CSS classes for content area
      updatePageWrapperClasses();
    };

    $scope.closeSidebar = function() {
      $scope.sidebarOpen = false;
      // Persist state in localStorage
      $window.localStorage.setItem('sidebarOpen', 'false');
      $rootScope.$broadcast('sidebarStateChanged', false);
      // Update CSS classes for content area
      updatePageWrapperClasses();
    };

    // Toggle sidebar function with CSS class management
    $scope.toggleSidebar = function() {
      $scope.sidebarOpen = !$scope.sidebarOpen;
      // Persist state in localStorage
      $window.localStorage.setItem('sidebarOpen', $scope.sidebarOpen.toString());
      $rootScope.$broadcast('sidebarStateChanged', $scope.sidebarOpen);
      // Update CSS classes for content area
      updatePageWrapperClasses();
    };

    // Update page wrapper classes based on sidebar state
    function updatePageWrapperClasses() {
      var pageWrapper = document.querySelector('.page-wrapper');
      if (pageWrapper) {
        if ($scope.sidebarOpen) {
          pageWrapper.classList.remove('sidebar-collapsed');
        } else {
          pageWrapper.classList.add('sidebar-collapsed');
        }
      }
    }

    // Initialize CSS classes on load
    function initializeCSSClasses() {
      updatePageWrapperClasses();
    }

    // Listen for toggle sidebar event from top nav
    $rootScope.$on('toggleSidebar', function() {
      $scope.toggleSidebar();
    });

    // Listen for open sidebar event from top nav
    $rootScope.$on('openSidebar', function() {
      $scope.openSidebar();
    });

    // Listen for sidebar state changes from other controllers
    $rootScope.$on('sidebarStateChanged', function(event, isOpen) {
      $scope.sidebarOpen = isOpen;
      console.log('🚪 Sidebar: State synchronized to:', isOpen);
    });

    // Listen for route changes to close mobile sidebar (but preserve desktop state)
    $rootScope.$on('$routeChangeStart', function() {
      // Only close sidebar on mobile
      if ($window.innerWidth <= 768) {
        $scope.closeSidebar();
      }
    });

    // UI Definition loading
    function fetchUiDefinition() {
      $scope.loading = true;

      $q.all([
        $http.get("/api/ui/messages-common"),
        $http.get("/api/ui/branding-common"),
        $http.get("/api/ui/table-common"),
        $http.get("/api/ui/page-header-common"),
        $http.get("/api/ui/sidebar")
      ])
      .then(function(responses) {
        $scope.ui = {
          messages: responses[0].data,
          branding: responses[1].data, 
          table: responses[2].data,
          pageHeader: responses[3].data,
          sidebar: responses[4].data
        };
        $scope.loading = false;
      })
      .catch(function(error) {
        console.error('SidebarController - UI API failed, using fallback:', error);
        // Comprehensive fallback data
        $scope.ui = {
          messages: {
            alerts: {
              errors: { user_switch_failed: "❌ Failed to switch user: {error}" }
            }
          },
          branding: { title: "Milepost" },
          table: { headers: { actions: "Actions" } },
          pageHeader: { title: "Navigation" },
          sidebar: {
            brand: {
              title: 'Milepost',
              subtitle: 'Assessment Tool'
            },
            navigation: {
              home: { label: 'Dashboard', icon: 'fa-home' },
              assessments: { label: 'New Assessment', icon: 'fa-plus-circle' },
              help: { label: 'Help', icon: 'fa-question-circle' },
              admin: { label: 'Admin', icon: 'fa-cog' }
            },
            userMenu: {
              logout: { label: 'Sign Out', icon: 'fa-sign-out-alt' }
            },
            buttons: {
              login: 'Sign In'
            }
          }
        };
        $scope.loading = false;
        $scope.error = 'Unable to load navigation content. Using default content.';
      });
    }

    // User info management
    function initUserInfo() {
      $scope.userInfo = null;

      if (msalAuthService.isAuthenticated()) {
        console.log('🔐 SidebarController: User is authenticated, getting user info...');

        if (msalAuthService.getUserInfoDetailed) {
          msalAuthService.getUserInfoDetailed()
            .then(function(userInfo) {
              if (userInfo) {
                $scope.userInfo = {
                  profile: {
                    name: userInfo.displayName || userInfo.name || 'User',
                    upn: userInfo.upn || userInfo.email || 'user@example.com',
                    roles: userInfo.roles || []
                  }
                };
                console.log('🔐 SidebarController: Set detailed userInfo:', $scope.userInfo);
              }
            })
            .catch(function(error) {
              console.warn('🔐 SidebarController: Failed to get detailed user info:', error);
              setBasicUserInfo();
            });
        } else {
          setBasicUserInfo();
        }
      } else {
        console.log('🔐 SidebarController: User is not authenticated');
      }
    }

    function setBasicUserInfo() {
      var userInfo = msalAuthService.getUserInfo();
      if (userInfo) {
        $scope.userInfo = {
          profile: {
            name: userInfo.name || userInfo.displayName || 'User',
            upn: userInfo.upn || userInfo.email || 'user@example.com',
            roles: userInfo.roles || []
          }
        };
        console.log('🔐 SidebarController: Set basic userInfo:', $scope.userInfo);
      }
    }

    function loadUserInfo() {
      console.log('🔄 SidebarController: Loading user info...');

      fetch('/api/user')
        .then(function(response) {
          if (!response.ok) {
            throw new Error('Failed to fetch user info');
          }
          return response.json();
        })
        .then(function(userData) {
          console.log('✅ SidebarController: User info loaded:', userData);
          $scope.$apply(function() {
            $scope.userInfo = userData;
            $scope.currentMockUser = userData.currentMockUser;
          });
        })
        .catch(function(error) {
          console.error('❌ SidebarController: Error loading user info:', error);
        });
    }

    // Development mode functions
    function checkDevelopmentMode() {
      console.log('🔐 SidebarController: Checking development mode...');
      
      $http.get('/api/environment')
        .then(function(response) {
          const env = response.data ? response.data.env : 'development';
          
          if (env === 'development') {
            console.log('🔐 SidebarController: Development mode detected');
            $scope.isDevelopment = true;
            loadMockUsers();
          } else {
            console.log('🔐 SidebarController: Production mode detected');
            $scope.isDevelopment = false;
          }
        })
        .catch(function(error) {
          console.log('🔐 SidebarController: Could not determine environment:', error);
          $scope.isDevelopment = false;
        });
    }

    function loadMockUsers() {
      if (!$scope.isDevelopment) {
        return;
      }

      $http.get('/api/dev/users')
        .then(function(response) {
          console.log('🔐 SidebarController: Mock users loaded:', response.data);
          $scope.mockUsers = response.data || [];
        })
        .catch(function(error) {
          console.error('🔐 SidebarController: Failed to load mock users:', error);
          // Fallback mock users
          $scope.mockUsers = [
            {
              key: 'admin',
              name: 'Admin User (Fallback)',
              roles: ['Assessment.Admin'],
              isCurrent: true
            },
            {
              key: 'contributor', 
              name: 'Contributor User (Fallback)',
              roles: ['Assessment.Contributor'],
              isCurrent: false
            },
            {
              key: 'reader',
              name: 'Reader User (Fallback)',
              roles: ['Assessment.Reader'],
              isCurrent: false
            }
          ];
        });
    }

    // User switching for development
    $scope.switchMockUser = function(userType) {
      console.log('🔄 SidebarController: Switching to user type:', userType);

      fetch('/api/dev/switch-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userType: userType })
      })
      .then(function(response) {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(function(data) {
        console.log('✅ SidebarController: User switched successfully:', data);
        loadUserInfo();
        
        // Store flag and reload page to ensure all controllers re-evaluate permissions
        try {
          $window.sessionStorage.setItem('coecheck_role_switched', 'true');
        } catch (_) {}
        $window.location.reload(true);
      })
      .catch(function(error) {
        console.error('❌ SidebarController: Error switching user:', error);
        var errorMessage = ($scope.ui && $scope.ui.messages && $scope.ui.messages.alerts && $scope.ui.messages.alerts.errors && $scope.ui.messages.alerts.errors.user_switch_failed) || "❌ Failed to switch user: {error}";
        alert(errorMessage.replace("{error}", error.message));
      });
    };

    // Logout function
    $scope.logout = function() {
      msalAuthService.logout()
        .then(function() {
          $rootScope.$broadcast('msal:logout');
        })
        .catch(function(error) {
          console.error('Logout failed:', error);
          $rootScope.$broadcast('msal:logout');
        });
    };

    // Listen for login/logout events
    $rootScope.$on('msal:loginSuccess', function(event, account) {
      console.log('🔐 SidebarController: Login success event received:', account);
      if (account) {
        $scope.userInfo = {
          profile: {
            name: account.name || account.username || 'User',
            upn: account.upn || account.email || 'user@example.com',
            roles: account.roles || []
          }
        };
        $scope.$applyAsync();
      }
    });

    $rootScope.$on('msal:logout', function() {
      $scope.userInfo = null;
      if ($scope.rbac) {
        $scope.rbac.userRoles = [];
        $scope.rbac.privilegeLevel = null;
      }
      $scope.$applyAsync();
    });

    // Refresh function for dynamic content
    $scope.refreshContent = fetchUiDefinition;

    console.log('✅ SidebarController: Initialization complete');
  }
})();
