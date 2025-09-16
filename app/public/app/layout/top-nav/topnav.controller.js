(function () {
  "use strict";

  console.log(
    "🔥 TOPNAV CONTROLLER IIFE EXECUTING - " + new Date().toISOString()
  );

  angular.module("app").controller("TopNavController", TopNavController);

  // Include all services actually used below
  TopNavController.$inject = [
    "$scope",
    "$rootScope",
    "$http",
    "$q",
    "$window",
    "rbacService",
    "msalAuthService",
  ];

  function TopNavController(
    $scope,
    $rootScope,
    $http,
    $q,
    $window,
    rbacService,
    msalAuthService
  ) {
    /* jshint validthis:true */
    var vm = this;
    vm.title = "topnav";

    console.log(
      "🚀 TopNavController: INITIALIZED SUCCESSFULLY (MINIMAL VERSION)"
    );
    console.log("🚀 TopNavController: $scope available:", !!$scope);
    console.log(
      "🚀 TopNavController LOADED - No alert, checking loadMockUsers call"
    );

    // Initialize navbar collapse state
    $scope.isNavCollapsed = true;
    $scope.loading = true;
    $scope.dropdownOpen = false; // track user dropdown state

    // Search functionality
    $scope.searchQuery = '';
    $scope.searchResults = [];
    $scope.searchLoading = false;
    var searchTimeout;

    // Breadcrumbs functionality
    $scope.breadcrumbs = [];

    // Search functions
    $scope.performSearch = function() {
      if (!$scope.searchQuery || $scope.searchQuery.trim().length < 2) {
        $scope.searchResults = [];
        return;
      }
      
      $scope.searchLoading = true;
      
      // Call Azure Search API (placeholder for now)
      $http.get('/api/search?q=' + encodeURIComponent($scope.searchQuery.trim()))
        .then(function(response) {
          $scope.searchResults = response.data.results || [];
          $scope.searchLoading = false;
        })
        .catch(function(error) {
          console.error('Search failed:', error);
          $scope.searchResults = [];
          $scope.searchLoading = false;
        });
    };

    $scope.handleSearchKeyup = function(event) {
      if (event.keyCode === 27) { // Escape key
        $scope.searchQuery = '';
        $scope.searchResults = [];
        return;
      }
      
      // Debounce search
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
      
      if ($scope.searchQuery && $scope.searchQuery.trim().length >= 2) {
        searchTimeout = setTimeout(function() {
          $scope.performSearch();
        }, 300);
      } else {
        $scope.searchResults = [];
      }
    };

    $scope.selectSearchResult = function(result) {
      $scope.searchResults = [];
      $scope.searchQuery = '';
      if (result.url) {
        window.location.hash = result.url;
      }
    };

    // Breadcrumb functions
    function updateBreadcrumbs() {
      var path = window.location.hash.replace('#', '') || '/';
      var pathParts = path.split('/').filter(function(part) { return part.length > 0; });
      
      $scope.breadcrumbs = [
        { label: 'Home', url: '#/', icon: 'home' }
      ];
      
      var currentPath = '#/';
      for (var i = 0; i < pathParts.length; i++) {
        var part = pathParts[i];
        currentPath += part;
        
        // Map common paths to readable names
        var label = mapPathToLabel(part, pathParts, i);
        var breadcrumb = { 
          label: label, 
          url: i < pathParts.length - 1 ? currentPath : null 
        };
        
        $scope.breadcrumbs.push(breadcrumb);
        currentPath += '/';
      }
    }

    function mapPathToLabel(part, pathParts, index) {
      var pathMap = {
        'dashboard': 'Dashboard',
        'assessments': 'Assessments',
        'new': 'New Assessment',
        'admin': 'Administration',
        'assessment-types': 'Assessment Types',
        'help': 'Help',
        'profile': 'Profile',
        'settings': 'Settings'
      };
      
      return pathMap[part] || part.charAt(0).toUpperCase() + part.slice(1);
    }

    // Listen for route changes to update breadcrumbs
    $rootScope.$on('$routeChangeSuccess', function() {
      updateBreadcrumbs();
    });

    // Initialize breadcrumbs
    updateBreadcrumbs();

    // Permanent pill width lock variables - SIMPLIFIED APPROACH
    var PERMANENT_LOCK_DELAY = 150; // ms after load to lock

    function applyPermanentPillLock() {
      var trigger = document.getElementById('userDropdown');
      if(!trigger || trigger.hasAttribute('data-width-locked')) return;
      
      // Simple: just lock the computed width
      var computedStyle = window.getComputedStyle(trigger);
      var width = computedStyle.width;
      trigger.style.width = width;
      trigger.setAttribute('data-width-locked', 'true');
      
      console.log('[PILL-LOCK] Locked width at:', width);
    }

    // Apply lock once after page settles
    setTimeout(applyPermanentPillLock, PERMANENT_LOCK_DELAY);
    
    // Initialize sidebar state from localStorage to match other controllers
    var savedSidebarState = $window.localStorage.getItem('sidebarOpen');
    $scope.sidebarOpen = savedSidebarState !== null ? savedSidebarState === 'true' : true;
    
    console.log('🍔 TopNav: Initial sidebar state from localStorage:', $scope.sidebarOpen);

    // Listen for sidebar state changes
    $rootScope.$on('sidebarStateChanged', function(event, isOpen) {
      $scope.sidebarOpen = isOpen;
      console.log('🍔 TopNav: Sidebar state changed to:', isOpen);
    });

    // Fetch UI definitions from common files
    function fetchUiDefinition() {
      $q.all([
        $http.get("/api/ui/messages-common"),
        $http.get("/api/ui/branding-common"),
        $http.get("/api/ui/table-common"),
        $http.get("/api/ui/page-header-common")
      ])
      .then(function(responses) {
        $scope.ui = {
          messages: responses[0].data,
          branding: responses[1].data,
          table: responses[2].data,
          pageHeader: responses[3].data
        };
        $scope.loading = false;
      })
      .catch(function(error) {
        console.log("Failed to load UI definitions, using fallbacks:", error);
        // Comprehensive fallback data
        $scope.ui = {
          messages: {
            alerts: {
              success: { user_switch_success: "✅ Switched to {userType} user successfully!" },
              errors: { user_switch_failed: "❌ Failed to switch user: {error}" }
            },
            debug: { rbac_summary_title: "🔍 RBAC Debug Summary:" }
          },
          branding: { title: "COECheck" },
          table: { headers: { actions: "Actions" } },
          pageHeader: { title: "Navigation" }
        };
        $scope.loading = false;
      });
    }

    // Initialize UI definitions
    fetchUiDefinition();

    // Function to collapse navbar when nav item is clicked (mobile)
    $scope.collapseNavbar = function () {
      $scope.isNavCollapsed = true;

      // Also trigger Bootstrap 5 collapse if available
      if (typeof bootstrap !== "undefined") {
        var navbarCollapse = document.getElementById("navbarNav");
        if (navbarCollapse && navbarCollapse.classList.contains("show")) {
          var bsCollapse = new bootstrap.Collapse(navbarCollapse);
          bsCollapse.hide();
        }
      }
    };

    // Function to toggle sidebar
    $scope.toggleSidebar = function () {
      $rootScope.$broadcast('toggleSidebar');
    };

    // Function to open sidebar
    $scope.openSidebar = function () {
      $rootScope.$broadcast('openSidebar');
    };

    // Listen for Bootstrap collapse events to sync with Angular state
    $scope.$on("$viewContentLoaded", function () {
      var navbarCollapse = document.getElementById("navbarNav");
      if (navbarCollapse) {
        navbarCollapse.addEventListener("shown.bs.collapse", function () {
          $scope.$apply(function () {
            $scope.isNavCollapsed = false;
          });
        });

        navbarCollapse.addEventListener("hidden.bs.collapse", function () {
          $scope.$apply(function () {
            $scope.isNavCollapsed = true;
          });
        });
      }
    });

    // Debug functionality for troubleshooting RBAC
    $scope.openDebugConsole = function () {
      console.log("🐛 Opening RBAC Debug Console");
      $window.open("/debug-rbac", "_blank");
    };

    $scope.showDebugInfo = function () {
      console.log("🐛 Current Debug Info:", {
        userInfo: $scope.userInfo,
        rbac: $scope.rbac,
        msalStatus: msalAuthService.getUserInfo(),
        privilegeLevel: rbacService.getUserPrivilegeLevel(),
        userRoles: rbacService.getUserRoles(),
      });

      // Also show in UI alert for production debugging
      var debugSummary = ($scope.ui && $scope.ui.messages && $scope.ui.messages.debug && $scope.ui.messages.debug.rbac_summary_title) || "🔍 RBAC Debug Summary:";
      debugSummary += "\n";
      debugSummary +=
        "User: " + ($scope.userInfo.profile.name || "Unknown") + "\n";
      debugSummary +=
        "Privilege Level: " + ($scope.rbac.privilegeLevel || "unknown") + "\n";
      debugSummary +=
        "Roles: " +
        ($scope.rbac.userRoles ? $scope.rbac.userRoles.join(", ") : "none") +
        "\n";
      debugSummary +=
        "Can Manage Users: " + ($scope.rbac.canManageUsers || false) + "\n";
      debugSummary +=
        "Can Delete Assessments: " + ($scope.rbac.canDeleteAssessment || false);

      alert(debugSummary);
    };

    // TEST: Basic user info and functions for debugging
    $scope.userInfo = {
      profile: {
        name: "Test User (Minimal)",
        upn: "test@example.com",
      },
    };

    $scope.switchMockUser = function (userType) {
      console.log("🔥 Switching mock user to:", userType);

      // Call the backend API to switch users
      fetch("/api/dev/switch-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userType: userType }),
      })
        .then(function (response) {
          if (!response.ok) {
            throw new Error("Network response was not ok");
          }
          return response.json();
        })
        .then(function (data) {
          console.log("✅ User switched successfully:", data);
          // Reload user info after successful switch
          loadUserInfo();
          // Show success message
          var successMessage = ($scope.ui && $scope.ui.messages && $scope.ui.messages.alerts && $scope.ui.messages.alerts.success && $scope.ui.messages.alerts.success.user_switch_success) || "✅ Switched to {userType} user successfully!";
          alert(successMessage.replace("{userType}", userType));
        })
        .catch(function (error) {
          console.error("❌ Error switching user:", error);
          var errorMessage = ($scope.ui && $scope.ui.messages && $scope.ui.messages.alerts && $scope.ui.messages.alerts.errors && $scope.ui.messages.alerts.errors.user_switch_failed) || "❌ Failed to switch user: {error}";
          alert(errorMessage.replace("{error}", error.message));
        });
    };

    function loadUserInfo() {
      console.log("🔄 Loading user info...");

      fetch("/api/user")
        .then(function (response) {
          if (!response.ok) {
            throw new Error("Failed to fetch user info");
          }
          return response.json();
        })
        .then(function (userData) {
          console.log("✅ User info loaded:", userData);
          $scope.$apply(function () {
            $scope.userInfo = userData;
            $scope.currentMockUser = userData.currentMockUser;
            // Load user profile photo
            loadUserPhoto();
            // Refresh debug info when user info changes
            loadDebugInfo();
          });
        })
        .catch(function (error) {
          console.error("❌ Error loading user info:", error);
        });
    }

    function loadUserPhoto() {
      console.log("📸 Loading user profile photo...");
      
      // Skip photo loading in development mode
      if ($scope.isDevelopment && process?.env?.NODE_ENV === "development") {
        console.log("📸 Skipping photo load in development mode");
        return;
      }

      fetch("/api/user/photo")
        .then(function (response) {
          if (!response.ok) {
            // 404 is expected for users without profile photos
            if (response.status === 404) {
              console.log("📸 No profile photo found for user");
              return null;
            }
            throw new Error("Failed to fetch user photo");
          }
          return response.json();
        })
        .then(function (photoData) {
          console.log("✅ User photo data received");
          if (photoData && photoData.photo) {
            $scope.$apply(function () {
              if (!$scope.userInfo.profile) {
                $scope.userInfo.profile = {};
              }
              $scope.userInfo.profile.photo = photoData.photo;
              console.log("📸 Profile photo set successfully");
            });
          }
        })
        .catch(function (error) {
          console.log("📸 Profile photo not available:", error.message);
          // This is expected for many users - don't show as error
        });
    }

    // TopNav controller initialized successfully

    $scope.ui = {};
    $scope.loading = true;
    $scope.error = null;
    $scope.rbac = {}; // Expose RBAC capabilities to the view

    // Development user switching
    $scope.isDevelopment = false;
    $scope.mockUsers = [];
    $scope.currentMockUser = null;

    // Debug information for the user picker
    $scope.debugInfo = {
      appMode: "unknown",
      environment: "unknown",
      tokenRoles: [],
      userRoles: [],
      privilegeLevel: "unknown",
      tokenSource: "unknown",
    };

    activate();

    function activate() {
      console.log("🚀 TopNav Controller ACTIVATE function starting");
      fetchUiDefinition();
      // Setup the navigation actions
      initNav();
      // Note: moved loadDebugInfo() to after RBAC initialization

      console.log("🚀 About to call checkDevelopmentMode");
      // Check if we're in development mode and load mock users
      checkDevelopmentMode();

      console.log("🚀 About to call loadMockUsers directly");
      // Load mock users for development
      loadMockUsers();
      console.log("🚀 About to call loadUserInfo");
      // Load current user info
      loadUserInfo();

      // Initialize RBAC first, then set user info so navbar can render role
      rbacService
        .initialize()
        .then(function () {
          // Set RBAC permissions for navigation
          $scope.rbac = {
            canManageUsers: rbacService.canManageUsers(),
            canDeleteAssessment: rbacService.canDeleteAssessment(),
            canCreateAssessment: rbacService.canCreateAssessment(),
            canEditAssessment: rbacService.canEditAssessment(),
            canExportData: rbacService.canExportData(),
            canViewAssessment: rbacService.canViewAssessment(),
            userRoles: rbacService.getUserRoles(),
            privilegeLevel: rbacService.getUserPrivilegeLevel(),
          };

          console.log(
            "🔐 TopNav Controller: RBAC permissions set:",
            $scope.rbac
          );

          // Initialize user info after RBAC so we can show role badge
          initUserInfo();

          // Load debug info AFTER RBAC is initialized
          loadDebugInfo();
        })
        .catch(function (error) {
          console.error(
            "🔐 TopNav Controller: RBAC initialization failed:",
            error
          );
          // Continue with basic user info even if RBAC fails
          initUserInfo();
          // Still load debug info to show the error state
          loadDebugInfo();
        });
    }

    function initUserInfo() {
      $scope.userInfo = null;

      console.log("🔐 TopNav Controller: Initializing user info...");

      if (msalAuthService.isAuthenticated()) {
        console.log(
          "🔐 TopNav Controller: User is authenticated, getting user info..."
        );

        // Try to get detailed user info with roles first
        if (msalAuthService.getUserInfoDetailed) {
          msalAuthService
            .getUserInfoDetailed()
            .then(function (userInfo) {
              console.log(
                "🔐 TopNav Controller: Retrieved detailed user info:",
                userInfo
              );

              if (userInfo) {
                $scope.userInfo = {
                  profile: {
                    name: userInfo.displayName || userInfo.name || "User",
                    upn: userInfo.upn || userInfo.email || "user@example.com",
                    roles: userInfo.roles || [],
                  },
                };
                console.log(
                  "🔐 TopNav Controller: Set detailed userInfo:",
                  $scope.userInfo
                );
                // Load user profile photo
                loadUserPhoto();
              }
            })
            .catch(function (error) {
              console.warn(
                "🔐 TopNav Controller: Failed to get detailed user info, falling back to basic:",
                error
              );
              setBasicUserInfo();
            });
        } else {
          setBasicUserInfo();
        }
      } else {
        console.log("🔐 TopNav Controller: User is not authenticated");
      }
    }

    function setBasicUserInfo() {
      var account = msalAuthService.getUserInfo();
      console.log(
        "🔐 TopNav Controller: Retrieved basic account from MSAL service:",
        account
      );

      if (account) {
        $scope.userInfo = {
          profile: {
            name: account.name || account.username || "User",
            upn: account.upn || account.username || "user@example.com",
            roles: account.roles || [],
          },
        };
        console.log(
          "🔐 TopNav Controller: Set basic userInfo:",
          $scope.userInfo
        );
      } else {
        console.log("🔐 TopNav Controller: Account is null/undefined");
      }
    }

    // Listen for login success on root scope
    $rootScope.$on("msal:loginSuccess", function (event, account) {
      console.log(
        "🔐 TopNav Controller: Login success event received:",
        account
      );
      if (account) {
        $scope.userInfo = {
          profile: {
            name: account.name || account.username || "User",
            upn: account.upn || account.username || "user@example.com",
            roles: account.roles || [],
          },
        };
        // Refresh RBAC after login to update role badge
        rbacService.initialize().then(function () {
          $scope.rbac = {
            canManageUsers: rbacService.canManageUsers(),
            canDeleteAssessment: rbacService.canDeleteAssessment(),
            canCreateAssessment: rbacService.canCreateAssessment(),
            canEditAssessment: rbacService.canEditAssessment(),
            canExportData: rbacService.canExportData(),
            canViewAssessment: rbacService.canViewAssessment(),
            userRoles: rbacService.getUserRoles(),
            privilegeLevel: rbacService.getUserPrivilegeLevel(),
          };
        });
        console.log(
          "🔐 TopNav Controller: Updated userInfo after login:",
          $scope.userInfo
        );
        $scope.$applyAsync();
      } else {
        console.log("🔐 TopNav Controller: Login success but account is null");
      }
    });

    // Listen for logout on root scope
    $rootScope.$on("msal:logout", function () {
      $scope.userInfo = null;
      if ($scope.rbac) {
        $scope.rbac.userRoles = [];
        $scope.rbac.privilegeLevel = null;
      }
      $scope.$applyAsync();
    });

    function fetchUiDefinition() {
      $scope.loading = true;

      $http
        .get("/api/ui/topnav")
        .then(function (response) {
          console.log(
            "TopNavController - UI API response received:",
            response.data
          );
          $scope.ui = response.data;
          $scope.loading = false;
        })
        .catch(function (error) {
          console.error(
            "TopNavController - UI API failed, using fallback:",
            error
          );
          // Comprehensive fallback data for navigation
          $scope.ui = {
            brand: {
              title: "COECheck",
              subtitle: "Assessment Tool",
            },
            navigation: {
              home: "Home",
              assessments: "Assessments",
              groups: "Groups",
              admin: "Admin",
              help: "Help",
            },
            userMenu: {
              profile: "Profile",
              settings: "Settings",
              logout: "Sign Out",
            },
            tooltips: {
              home: "Go to dashboard",
              newAssessment: "Create a new assessment",
              groups: "Manage groups",
              admin: "Administration panel",
              help: "Help and documentation",
              logout: "Sign out of your account",
            },
          };
          $scope.loading = false;
          $scope.error =
            "Unable to load navigation content. Using default content.";
        });
    }

    function initNav() {
      // logout of the current user with the msal service
      $scope.logout = function () {
        msalAuthService
          .logout()
          .then(function () {
            // Broadcast logout event so all scopes update
            $rootScope.$broadcast("msal:logout");
          })
          .catch(function (error) {
            console.error("Logout failed:", error);
            // Still broadcast logout event to clear UI
            $rootScope.$broadcast("msal:logout");
          });
      };

      // implement the Bootstrap UI Dropdown control
      $scope.status = {
        isopen: false,
      };

      $scope.toggled = function (open) {
        console.log("Dropdown is now: ", open);
      };

      $scope.toggleDropdown = function ($event) {
        $event.preventDefault();
        $event.stopPropagation();
        $scope.status.isopen = !$scope.status.isopen;
      };

      function lockBodyScroll(){
        if($scope._scrollLocked) return; // idempotent
        $scope._savedScrollY = window.scrollY || window.pageYOffset || 0;
        var body = document.body;
        var html = document.documentElement;
        // Compute scrollbar width so layout doesn't shift when overflow hidden removes it
        var scrollBarWidth = window.innerWidth - html.clientWidth;
        if(scrollBarWidth > 0){
          $scope._savedBodyPaddingRight = body.style.paddingRight;
          body.style.paddingRight = scrollBarWidth + 'px';
        }
        body.classList.add('body-scroll-locked');
        html.classList.add('html-scroll-locked');
        body.style.top = (-$scope._savedScrollY) + 'px';
        body.style.width = '100%';
        body.style.position = 'fixed';
        $scope._scrollLocked = true;
      }

      function unlockBodyScroll(){
        if(!$scope._scrollLocked) return;
        var body = document.body;
        var html = document.documentElement;
        body.classList.remove('body-scroll-locked');
        html.classList.remove('html-scroll-locked');
        body.style.position = '';
        body.style.top = '';
        body.style.width = '';
        if(typeof $scope._savedBodyPaddingRight !== 'undefined'){
          body.style.paddingRight = $scope._savedBodyPaddingRight;
          delete $scope._savedBodyPaddingRight;
        }
        var y = $scope._savedScrollY || 0;
        window.scrollTo(0, y);
        $scope._scrollLocked = false;
      }

      // Watch for dropdown open state changes - SIMPLIFIED
      $scope.$watch('dropdownOpen', function(isOpen){
        try {
          if(isOpen){
            lockBodyScroll();
            // Note: Removed dynamic footer padding since footer is no longer sticky
          } else {
            unlockBodyScroll();
          }
        } catch(e){ console.warn('TopNav: scroll lock toggle failed', e); }
      });

      // Pre-measure width on mousedown (before focus/aria-expanded toggles) to avoid race with layout changes
      (function attachPreMeasure(){
        var trigger = document.getElementById('userDropdown');
        if(!trigger) return;
        if(trigger._preMeasureBound) return;
        trigger.addEventListener('mousedown', function(){
          if(trigger.hasAttribute('data-permanent-pill-lock')) return; // permanent lock takes precedence
          if(trigger._lockedWidth) return; // already locked this open cycle
          var rect = trigger.getBoundingClientRect();
          var px = rect.width;
          trigger.style.width = px + 'px';
          trigger.style.minWidth = px + 'px';
          trigger.style.maxWidth = px + 'px';
          trigger.style.setProperty('--locked-pill-width', px + 'px');
          trigger.setAttribute('data-pill-locked','true');
        }, { capture: true });
        trigger._preMeasureBound = true;
      })();

      // Ensure scroll lock cleared on scope destroy / route change
      $scope.$on('$destroy', function(){ unlockBodyScroll(); });
    }

    // Development mode functions
    function checkDevelopmentMode() {
      console.log("🔐 TopNav Controller: Checking development mode...");
      // Check if we're in development mode by calling environment API
      $http
        .get("/api/environment")
        .then(function (response) {
          console.log(
            "🔐 TopNav Controller: Environment response:",
            response.data
          );
          const env = response.data ? response.data.env : "development";

          // Only enable development mode for actual development environment
          // Disable for production and production_local
          if (env === "development") {
            console.log(
              "🔐 TopNav Controller: Development mode detected, setting isDevelopment = true"
            );
            $scope.isDevelopment = true;
            loadMockUsers();
          } else {
            console.log(
              "🔐 TopNav Controller: Production mode detected (env=" +
                env +
                "), setting isDevelopment = false"
            );
            $scope.isDevelopment = false;
          }
        })
        .catch(function (error) {
          console.log(
            "🔐 TopNav Controller: Could not determine environment:",
            error
          );
          // Default to false (production mode) if we can't determine environment
          $scope.isDevelopment = false;
        });
    }

    function loadDebugInfo() {
      console.log("🔍 Loading debug information...");

      // Get environment info
      $http
        .get("/api/environment")
        .then(function (response) {
          console.log("🔍 Environment response:", response.data);
          const env = response.data.env || "unknown";
          $scope.debugInfo.environment = env;

          // Set appMode properly to distinguish between development and production modes
          if (env === "development") {
            $scope.debugInfo.appMode = "development";
          } else if (env === "production_local") {
            $scope.debugInfo.appMode = "production_local";
          } else if (env === "production") {
            $scope.debugInfo.appMode = "production";
          } else {
            $scope.debugInfo.appMode = env;
          }

          console.log(
            "🔍 Debug info appMode set to:",
            $scope.debugInfo.appMode
          );
        })
        .catch(function (error) {
          console.error("🔍 Error loading environment info:", error);
          $scope.debugInfo.environment = "error";
          $scope.debugInfo.appMode = "error";
        });

      // Get user info and roles from MSAL service
      try {
        var userInfo = msalAuthService.getUserInfo();
        if (userInfo) {
          console.log("🔍 MSAL User Info:", userInfo);
          console.log("🔍 ID Token Claims:", userInfo.idTokenClaims);
          $scope.debugInfo.tokenSource = msalAuthService.isAuthenticated()
            ? "msal_authenticated"
            : "msal_not_authenticated";

          // Extract roles from token if available
          if (userInfo.idTokenClaims && userInfo.idTokenClaims.roles) {
            $scope.debugInfo.tokenRoles = userInfo.idTokenClaims.roles;
            console.log(
              "🔍 Token Roles from idTokenClaims.roles:",
              userInfo.idTokenClaims.roles
            );
          } else if (userInfo.roles) {
            $scope.debugInfo.tokenRoles = userInfo.roles;
            console.log("🔍 Token Roles from userInfo.roles:", userInfo.roles);
          } else {
            $scope.debugInfo.tokenRoles = ["no_roles_in_token"];
            console.log("🔍 No roles found in token");
          }

          // Also check for app roles in different locations
          if (userInfo.idTokenClaims && userInfo.idTokenClaims.app_roles) {
            console.log(
              "🔍 App Roles from idTokenClaims.app_roles:",
              userInfo.idTokenClaims.app_roles
            );
          }
        } else {
          $scope.debugInfo.tokenSource = "no_msal_user";
          $scope.debugInfo.tokenRoles = ["no_user_info"];
        }
      } catch (error) {
        console.error("🔍 Error getting MSAL user info:", error);
        $scope.debugInfo.tokenSource = "msal_error";
        $scope.debugInfo.tokenRoles = ["error"];
      }

      // Get RBAC info
      try {
        if (rbacService) {
          $scope.debugInfo.userRoles = rbacService.getUserRoles() || [
            "no_rbac_roles",
          ];
          $scope.debugInfo.privilegeLevel =
            rbacService.getUserPrivilegeLevel() || "no_privilege";
          console.log("🔍 RBAC Info:", {
            userRoles: $scope.debugInfo.userRoles,
            privilegeLevel: $scope.debugInfo.privilegeLevel,
            canCreateAssessment: rbacService.canCreateAssessment(),
            canDeleteAssessment: rbacService.canDeleteAssessment(),
          });
        } else {
          $scope.debugInfo.userRoles = ["no_rbac_service"];
          $scope.debugInfo.privilegeLevel = "no_rbac_service";
        }
      } catch (error) {
        console.error("🔍 Error getting RBAC info:", error);
        $scope.debugInfo.userRoles = ["rbac_error"];
        $scope.debugInfo.privilegeLevel = "rbac_error";
      }

      console.log("🔍 Debug info loaded:", $scope.debugInfo);
    }

    function loadMockUsers() {
      console.log("🔐 LOAD MOCK USERS FUNCTION STARTING");
      console.log("🔐 Current $scope.isDevelopment:", $scope.isDevelopment);

      // Don't load mock users in production or production_local mode
      if (!$scope.isDevelopment) {
        console.log(
          "🔐 TopNav Controller: Not in development mode, skipping mock users"
        );
        return;
      }

      console.log("🔐 About to make HTTP call to /api/dev/users");

      $http
        .get("/api/dev/users")
        .then(function (response) {
          console.log(
            "🔐 TopNav Controller: Mock users response:",
            response.data
          );
          if (response.data) {
            $scope.mockUsers = response.data.users;
            $scope.currentMockUser = response.data.currentUser;
            console.log(
              "🔐 TopNav Controller: Loaded mock users:",
              $scope.mockUsers
            );
            console.log(
              "🔐 TopNav Controller: Current mock user:",
              $scope.currentMockUser
            );
            console.log(
              "🔐 TopNav Controller: mockUsers length:",
              $scope.mockUsers ? $scope.mockUsers.length : "undefined"
            );

            // Force manual assignment for debugging
            if (!$scope.mockUsers || $scope.mockUsers.length === 0) {
              console.log("🔐 TopNav Controller: Creating fallback mock users");
              $scope.mockUsers = [
                {
                  key: "admin",
                  name: "Admin User",
                  roles: ["Assessment.Admin"],
                  isCurrent: true,
                },
                {
                  key: "contributor",
                  name: "Contributor User",
                  roles: ["Assessment.Contributor"],
                  isCurrent: false,
                },
                {
                  key: "reader",
                  name: "Reader User",
                  roles: ["Assessment.Reader"],
                  isCurrent: false,
                },
              ];
            }

            $scope.$applyAsync(); // Force UI update

            // Verify the scope variables after setting
            setTimeout(function () {
              console.log(
                "🔐 TopNav Controller: POST-UPDATE - isDevelopment:",
                $scope.isDevelopment
              );
              console.log(
                "🔐 TopNav Controller: POST-UPDATE - mockUsers:",
                $scope.mockUsers
              );
            }, 100);
          } else {
            console.log("🔐 TopNav Controller: No mock users data received");
          }
        })
        .catch(function (error) {
          console.error(
            "🔐 TopNav Controller: Failed to load mock users:",
            error
          );

          // Fallback mock users for debugging
          console.log(
            "🔐 TopNav Controller: Setting fallback mock users due to API error"
          );
          $scope.isDevelopment = true;
          $scope.mockUsers = [
            {
              key: "admin",
              name: "Admin User (Fallback)",
              roles: ["Assessment.Admin"],
              isCurrent: true,
            },
            {
              key: "contributor",
              name: "Contributor User (Fallback)",
              roles: ["Assessment.Contributor"],
              isCurrent: false,
            },
            {
              key: "reader",
              name: "Reader User (Fallback)",
              roles: ["Assessment.Reader"],
              isCurrent: false,
            },
          ];
          $scope.$applyAsync();
        });
    }

    $scope.switchMockUser = function (userType) {
      console.log(
        "🚨 CLICK DETECTED! switchMockUser function called with:",
        userType
      );

      // Only allow user switching in development mode
      if (!$scope.isDevelopment) {
        console.log(
          "🔐 TopNav Controller: User switching disabled in production mode"
        );
        return;
      }

      console.log("🔐 TopNav Controller: Switching to mock user:", userType);

      $http
        .post("/api/dev/switch-user", { userType: userType })
        .then(function (response) {
          if (response.data.success) {
            $scope.currentMockUser = response.data.currentUser;
            console.log(
              "🔐 TopNav Controller: Successfully switched to:",
              userType
            );

            // Refresh RBAC state from server and then force a full page reload
            rbacService.refresh().finally(function () {
              try {
                // Persist a small flag to show we intentionally refreshed after role change
                $window.sessionStorage.setItem(
                  "coecheck_role_switched",
                  "true"
                );
              } catch (_) {}
              // Hard reload to ensure all routes/controllers re-evaluate permissions
              $window.location.reload(true);
            });
          }
        })
        .catch(function (error) {
          console.error("Failed to switch mock user:", error);
        });
    };

    // Refresh function for dynamic content updates
    $scope.refreshContent = fetchUiDefinition;
  }
})();
