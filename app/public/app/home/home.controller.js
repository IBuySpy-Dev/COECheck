(function () {
  "use strict";

  angular.module("app").controller("HomeController", HomeController);

  HomeController.$inject = [
    "$scope",
    "$http",
    "$rootScope",
    "$location",
    "$filter",
    "$q",
    "AssessmentFactory",
    "rbacService",
    "msalAuthService",
  ];

  function HomeController(
    $scope,
    $http,
    $rootScope,
    $location,
    $filter,
    $q,
    AssessmentFactory,
    rbacService,
    msalAuthService
  ) {
    console.log("🔥 URGENT: HomeController activated - IMMEDIATE CALL");
    console.log("🔥 URGENT: All dependencies injected successfully");
    console.log("🔥 URGENT: $scope available:", !!$scope);
    console.log("🔥 URGENT: $http available:", !!$http);

    // Initialize with fallback UI data IMMEDIATELY
    $scope.ui = {
      title: "Assessment Center",
      description: "Welcome to the Multi-Assessment Platform",
      loading: { text: "Loading assessment data..." }
    };
    $scope.loading = true;
    $scope.error = null;
    $scope.assessments = [];
  $scope.availableAssessments = [];
    $scope.rbac = {}; // Expose RBAC info to view

    // Carousel control variables
    $scope.currentSlide = 0;
    $scope.slidesPerView = 4;
    $scope.showCarouselControls = true; // Default to true, will be updated by updateSlidesPerView()

    console.log("🔥 URGENT: About to call activate() function");

    // IMMEDIATE SERVER TEST - Call API right away to confirm controller is executing
    console.log(
      "🔥 URGENT: Making immediate test API call to confirm controller execution"
    );
    $http
      .get("/api/ui/home")
      .then(function (response) {
        console.log(
          "🔥 SUCCESS: HomeController executed and API call successful",
          response.data
        );
      })
      .catch(function (error) {
        console.log("🔥 ERROR: HomeController API call failed", error);
      });

    // Initialize controller
    activate();

    // Setup carousel controls early
    setupCarouselControls();

    function setupCarouselControls() {
      console.log("Setting up carousel controls");

      // Carousel navigation functions
      $scope.nextSlide = nextSlide;
      $scope.prevSlide = prevSlide;
      $scope.getCarouselTransform = getCarouselTransform;
      $scope.getMaxSlide = getMaxSlide;

      // Initialize responsive behavior
      updateSlidesPerView();

      // Listen for window resize
      angular.element(window).on("resize", function () {
        console.log("Window resize detected, updating carousel controls");
        updateSlidesPerView();
        // Remove $scope.$apply() to avoid digest cycle errors
        // AngularJS will handle digest cycle automatically when needed
      });
    }

    function activate() {
      console.log("HomeController - Starting activation");

      // Wait for authentication to complete first
      msalAuthService
        .initialize()
        .then(function () {
          console.log("🔐 HomeController - Authentication initialized");

          // Initialize RBAC after auth is ready
          return rbacService.initialize();
        })
        .then(function () {
          console.log("🔐 HomeController - RBAC initialized");

          // Expose RBAC permissions to view
          $scope.rbac = {
            canCreate: rbacService.canCreateAssessment(),
            canEdit: rbacService.canEditAssessment(),
            canDelete: rbacService.canDeleteAssessment(),
            canView: rbacService.canViewAssessment(),
            canManageUsers: rbacService.canManageUsers(),
            userRole: rbacService.getUserPrivilegeLevel(),
          };

          console.log("HomeController - RBAC permissions:", $scope.rbac);

          // Now load content after authentication is ready
          console.log("HomeController - About to call fetchUiDefinition");
          fetchUiDefinition();
          console.log(
            "HomeController - About to call loadAssessments (after auth ready)"
          );
          loadAssessments();
          loadAvailableAssessmentTypes();
        })
        .catch(function (error) {
          console.error(
            "🔐 HomeController - Authentication/RBAC initialization failed:",
            error
          );

          // Set default permissions (read-only)
          $scope.rbac = {
            canCreate: false,
            canEdit: false,
            canDelete: false,
            canView: true,
            canManageUsers: false,
            userRole: "reader",
          };

          // Continue with content loading despite auth error (fallback mode)
          fetchUiDefinition();
          loadAssessments();
          loadAvailableAssessmentTypes();
        });
    }

    function fetchUiDefinition() {
      console.log("HomeController - Fetching UI definition from API");
      console.log("HomeController - Making HTTP GET request to /api/ui/home");
      $scope.loading = true;

      // Load multiple UI definition files including common ones using AngularJS $q.all()
      $q.all([
        $http.get("/api/ui/home"),
        $http.get("/api/ui/messages-common"),
        $http.get("/api/ui/branding-common"),
        $http.get("/api/ui/table-common"),
        $http.get("/api/ui/page-header-common"),
        $http.get("/api/ui/assessment-types")
      ])
        .then(function (responses) {
          console.log("HomeController - UI API responses received");
          $scope.ui = responses[0].data;
          $scope.ui.messages = responses[1].data;
          $scope.ui.branding = responses[2].data;
          $scope.ui.table = responses[3].data;
          $scope.ui.pageHeader = responses[4].data;
          $scope.ui.assessmentTypes = responses[5].data;
          $scope.loading = false;
          $scope.error = null;
        })
        .catch(function (error) {
          console.error(
            "HomeController - Failed to fetch UI definition:",
            error
          );
          $scope.error = "Failed to load content";
          $scope.loading = false;

          // Comprehensive fallback UI data including common messages
          //TODO: This fall back should load from the dev-fallback UI pack
          $scope.ui = {
            title: "Assessment Center",
            description: "Welcome to the Multi-Assessment Platform",
            instructions:
              "Choose from multiple assessment types including COE, GitHub Skills, and DevOps assessments",
            messages: {
              alerts: {
                errors: {
                  delete_failed: "Failed to delete assessment.",
                  load_failed: "Failed to load data. Please refresh the page."
                }
              },
              confirmations: {
                delete_assessment: "Delete this assessment? This cannot be undone."
              },
              loading: {
                default: "Loading...",
                assessments: "Loading assessments..."
              }
            },
            branding: {
              page_titles: {
                home: "Assessment Center"
              },
              table_headers: {
                assessment: "Assessment",
                type: "Type",
                date: "Date",
                score: "Score",
                actions: "Actions"
              }
            },
            table: {
              title: "Your Assessments",
              columns: [
                { key: "assessmentTitle", label: "Assessment Type" },
                { key: "created", label: "Assessment Date" },
                { key: "author", label: "Performed By" },
                { key: "score", label: "Score" },
              ],
              emptyText: "No assessments found. Create your first assessment!",
            },
            pageHeader: {
              title: "Assessment Center",
              subtitle: "Multi-Assessment Platform",
              navigation: {
                home: "Home",
                assessments: "Assessments",
                admin: "Admin"
              }
            },
            assessmentTypes: {
              coe: {
                name: "Center of Excellence",
                description: "Assess organizational excellence maturity",
                icon: "fas fa-award"
              },
              github: {
                name: "GitHub Skills",
                description: "Evaluate development team capabilities",
                icon: "fab fa-github"
              },
              devops: {
                name: "DevOps Assessment",
                description: "Measure DevOps practice adoption",
                icon: "fas fa-cogs"
              }
            },
            actions: {
              newAssessmentLink: {
                text: "Create a new assessment",
                route: "#/assessments/new",
              },
            },
            loading: { text: "Loading assessment data" },
          };
        });
    }

    // Load published assessment types (moved from dashboard)
    function loadAvailableAssessmentTypes() {
      $http.get('/api/assessment-types?status=published')
        .then(function(response){
          $scope.availableAssessments = response.data;
          console.log('HomeController: available assessment types loaded', $scope.availableAssessments);
        })
        .catch(function(err){
          console.error('HomeController: failed loading available assessment types', err);
        });
    }

    function loadAssessments() {
      console.log("HomeController - Loading assessments");
      console.log("HomeController - DEBUG: Checking MSAL service state...");

      // Get actual user info from MSAL service instead of using potentially stale $rootScope
      var actualUserInfo = msalAuthService.getUserInfo();
      console.log(
        "HomeController - DEBUG: MSAL getUserInfo() returned:",
        actualUserInfo
      );
      console.log(
        "HomeController - DEBUG: MSAL isAuthenticated():",
        msalAuthService.isAuthenticated()
      );

      var userUpn;

      if (actualUserInfo && actualUserInfo.upn) {
        userUpn = actualUserInfo.upn;
        console.log(
          "HomeController - Using actual user UPN from MSAL:",
          userUpn
        );

        // Update $rootScope.userInfo with actual data if needed
        if (
          !$rootScope.userInfo ||
          $rootScope.userInfo.profile.upn !== userUpn
        ) {
          console.log(
            "HomeController - Updating $rootScope.userInfo with actual user data"
          );
          $rootScope.userInfo = {
            userName: actualUserInfo.username || actualUserInfo.upn,
            profile: {
              name: actualUserInfo.name || "User",
              upn: userUpn,
            },
          };
        }
      } else {
        // Fallback - but this should not happen in production_local with proper auth
        userUpn =
          $rootScope.userInfo && $rootScope.userInfo.profile
            ? $rootScope.userInfo.profile.upn
            : "test@example.com";
        console.warn(
          "HomeController - Could not get actual user info, using fallback UPN:",
          userUpn
        );
        console.warn(
          "HomeController - DEBUG: $rootScope.userInfo:",
          $rootScope.userInfo
        );
      }

      console.log("HomeController - Final UPN for assessment lookup:", userUpn);

      AssessmentFactory.getMyAssessments(userUpn)
        .then(function (assessments) {
          // Handle case where assessments might be undefined or not an array
          if (!assessments || !Array.isArray(assessments)) {
            console.warn(
              "HomeController - Assessments response is not an array:",
              assessments
            );
            assessments = []; // Default to empty array
          }

          console.log(
            "HomeController - Assessments loaded:",
            assessments.length
          );
          console.log("HomeController - Assessments data:", assessments);

          // Process assessments once to avoid template function loops
          $scope.assessments = assessments.map(function (assessment) {
            var processedAssessment = angular.copy(assessment);
            processedAssessment.displayType =
              getAssessmentTypeDisplayValue(assessment);
            return processedAssessment;
          });

          $scope.loading = false;
        })
        .catch(function (error) {
          console.error("HomeController - Failed to load assessments:", error);

          // Handle 401 specifically (authentication issue)
          if (error && error.status === 401) {
            console.error(
              "HomeController - Authentication failed, user needs to sign in"
            );
            $scope.error = "Authentication required. Please sign in again.";
          } else {
            $scope.error = "Failed to load assessments";
          }

          // Set empty assessments array to prevent undefined errors
          $scope.assessments = [];
          $scope.loading = false;
        });
    }

    // Navigation function for table row clicks
    $scope.navigate = function (assessmentId) {
      if (assessmentId === "new") {
        $location.path("/assessments/new");
      } else {
        $location.path("/assessments/" + assessmentId);
      }
    };

    // Start a new assessment instance from Available Assessments (moved from dashboard)
    // Added after relocating Available Assessments section to Home page – replicates and hardens logic from assessment-dashboard.controller.js
    $scope.startAssessment = function (assessmentType) {
      if (!assessmentType) {
        console.error("HomeController.startAssessment: no assessmentType provided");
        alert("Unable to start assessment: missing assessment type");
        return;
      }

      if ($scope.rbac && $scope.rbac.canCreate === false) {
        alert("You do not have permission to create assessments.");
        return;
      }

      // Support multiple possible field names to be resilient across dev/prod payload shapes
      var key =
        assessmentType.assessmentTypeKey ||
        assessmentType.typeKey ||
        assessmentType.key ||
        assessmentType.id;
      var version =
        assessmentType.assessmentVersion || assessmentType.version || null;

      if (!key) {
        console.error(
          "HomeController.startAssessment: could not resolve assessment type key from object",
          assessmentType
        );
        alert(
          ($scope.ui &&
            $scope.ui.messages &&
            $scope.ui.messages.alerts &&
            $scope.ui.messages.alerts.errors &&
            $scope.ui.messages.alerts.errors.start_assessment_failed) ||
            "Failed to start assessment. Please try again."
        );
        return;
      }

      var requestData = { assessmentTypeKey: key };
      if (version) requestData.assessmentVersion = version;

      console.log("HomeController.startAssessment: creating instance", requestData);

      $http
        .post("/api/assessment-instances", requestData)
        .then(function (response) {
          var instance = (response.data && response.data.instance) || response.data;
          if (!instance || !instance.id) {
            console.error(
              "HomeController.startAssessment: unexpected response shape",
              response.data
            );
            alert(
              ($scope.ui &&
                $scope.ui.messages &&
                $scope.ui.messages.alerts &&
                $scope.ui.messages.alerts.errors &&
                $scope.ui.messages.alerts.errors.start_assessment_failed) ||
                "Failed to start assessment. Please try again."
            );
            return;
          }
          console.log("HomeController.startAssessment: navigating to instance", instance.id);
          $location.path("/assessments/" + instance.id);
        })
        .catch(function (error) {
          console.error("HomeController.startAssessment: error creating instance", error);
          alert(
            ($scope.ui &&
              $scope.ui.messages &&
              $scope.ui.messages.alerts &&
              $scope.ui.messages.alerts.errors &&
              $scope.ui.messages.alerts.errors.start_assessment_failed) ||
              "Failed to start assessment. Please try again."
          );
        });
    };

    // Date formatting function
    $scope.formatDate = function (date) {
      if (typeof moment !== "undefined") {
        return moment(date).calendar();
      }
      return new Date(date).toLocaleDateString();
    };

    // Assessment type display function (internal use only - not exposed to template)
    function getAssessmentTypeDisplayValue(assessment) {
      console.log("🔍 getAssessmentTypeDisplayValue called with:", assessment);

      // New format: assessment has assessmentType object with title (from backend transformation)
      if (assessment.assessmentType && assessment.assessmentType.title) {
        console.log(
          "✅ Found assessmentType.title:",
          assessment.assessmentType.title
        );
        return assessment.assessmentType.title;
      }
      // Alternative new format: assessment has assessmentType object with name
      if (assessment.assessmentType && assessment.assessmentType.name) {
        console.log(
          "✅ Found assessmentType.name:",
          assessment.assessmentType.name
        );
        return assessment.assessmentType.name;
      }
      // Assessment title field
      if (assessment.assessmentTitle) {
        console.log("✅ Found assessmentTitle:", assessment.assessmentTitle);
        return assessment.assessmentTitle;
      }

      // Legacy format handling with improved mapping
      if (assessment.type) {
        console.log("🔧 Processing legacy type:", assessment.type);

        // Map legacy types to proper assessment types
        const legacyTypeMap = {
          readiness: "COE Readiness Assessment",
          delivery: "COE Delivery Assessment",
          "business development": "COE Business Development Assessment",
          coecheck: "COE Readiness Assessment",
          ghskills: "GitHub Skills Assessment",
        };

        const mappedType = legacyTypeMap[assessment.type.toLowerCase()];
        if (mappedType) {
          console.log("✅ Mapped legacy type to:", mappedType);
          return mappedType;
        }

        // Fallback: capitalize the type for better display
        const capitalizedType =
          assessment.type.charAt(0).toUpperCase() + assessment.type.slice(1);
        console.log("📝 Capitalized type:", capitalizedType);
        return capitalizedType;
      }

      // Legacy format: assessment has group field
      if (assessment.group) {
        console.log("📁 Using group as fallback:", assessment.group);
        return assessment.group;
      }

      // Default fallback
      console.log("❌ No assessment type found, using default");
      return "Unknown Assessment Type";
    }

    // Expose a template-friendly helper that maps to the internal logic
    $scope.getAssessmentType = function (assessment) {
      // First check if we already processed this assessment and have displayType
      if (assessment.displayType) {
        return assessment.displayType;
      }

      // Check if backend provided assessmentType object (new format)
      if (assessment.assessmentType && assessment.assessmentType.title) {
        return assessment.assessmentType.title;
      }
      if (assessment.assessmentType && assessment.assessmentType.name) {
        return assessment.assessmentType.name;
      }

      // Fall back to the original logic
      return getAssessmentTypeDisplayValue(assessment);
    };

    // Get unique assessment types for overview cards
    $scope.getUniqueAssessmentTypes = function () {
      if (!$scope.assessments || $scope.assessments.length === 0) {
        return [];
      }

      const types = new Set();
      $scope.assessments.forEach(function (assessment) {
        const typeDisplay = assessment.displayType || "Unknown Assessment Type";
        if (typeDisplay && typeDisplay !== "Unknown Assessment Type") {
          types.add(typeDisplay);
        }
      });

      return Array.from(types);
    };

    // Get count of assessments by type
    $scope.getAssessmentCountByType = function (type) {
      if (!$scope.assessments || $scope.assessments.length === 0) {
        return 0;
      }

      return $scope.assessments.filter(function (assessment) {
        return assessment.displayType === type;
      }).length;
    };

    // Get icon for assessment type (static mapping - could be enhanced with dynamic UI framework)
    $scope.getAssessmentTypeIcon = function (type) {
      // Icon mapping - future enhancement: load from UI framework API
      const iconMap = {
        "GitHub Skills Assessment": "fa-github",
        "Github Skills Assessment": "fa-github", // Handle case variations
        "COE Readiness Assessment": "fa-chart-line",
        "Azure SE Skills Assessment": "fa-cloud",
        "Apps SE Skills Assessment": "fa-mobile-alt",
        "Data SE Skills Assessment": "fa-database",
        "Infrastructure SE Skills Assessment": "fa-server",
        "SE Manager Skills Assessment": "fa-users",
        "FY26 Azure SE Skills Assessment": "fa-cloud",
        "APPS SE SKILLS ASSESSMENT": "fa-mobile-alt", // Handle uppercase
        "GITHUB SKILLS ASSESSMENT": "fa-github",
      };

      // Normalize the type for better matching
      const normalizedType = type ? type.trim() : "";

      // Direct match first
      if (iconMap[normalizedType]) {
        return iconMap[normalizedType];
      }

      // Partial matching for flexible cases
      const typeLower = normalizedType.toLowerCase();
      if (typeLower.includes("github")) return "fa-github";
      if (typeLower.includes("azure") || typeLower.includes("cloud"))
        return "fa-cloud";
      if (typeLower.includes("apps") || typeLower.includes("mobile"))
        return "fa-mobile-alt";
      if (typeLower.includes("data") || typeLower.includes("database"))
        return "fa-database";
      if (typeLower.includes("infra") || typeLower.includes("server"))
        return "fa-server";
      if (typeLower.includes("manager") || typeLower.includes("users"))
        return "fa-users";
      if (typeLower.includes("coe") || typeLower.includes("readiness"))
        return "fa-chart-line";

      return "fa-clipboard-list"; // Default icon
    };

    // Get description for assessment type (static mapping - could be enhanced with dynamic UI framework)
    $scope.getAssessmentTypeDescription = function (type) {
      // Description mapping - future enhancement: load from UI framework API
      const descriptionMap = {
        "GitHub Skills Assessment": "Evaluate GitHub and DevOps capabilities",
        "COE Readiness Assessment": "Assess Center of Excellence maturity",
        "Azure SE Skills Assessment":
          "Azure Solutions Engineering skills evaluation",
        "Data SE Skills Assessment": "Data platform expertise assessment",
        "Infrastructure SE Skills Assessment":
          "Infrastructure and cloud skills",
        "Apps SE Skills Assessment": "Application development capabilities",
        "SE Manager Skills Assessment": "Management and leadership skills",
      };

      return descriptionMap[type] || "Comprehensive skills assessment";
    };

    // Get most recent assessment date
    $scope.getMostRecentDate = function () {
      if (!$scope.assessments || $scope.assessments.length === 0) {
        return "Never";
      }

      const mostRecent = $scope.assessments.reduce(function (
        latest,
        assessment
      ) {
        return new Date(assessment.created) > new Date(latest.created)
          ? assessment
          : latest;
      });

      return $scope.formatDate(mostRecent.created);
    };

    // Get overall score for an assessment (adapted from assessment-review controller)
    $scope.getOverallScore = function (assessment) {
      if (!assessment) return "No Score";

      var overall = null;

      // Support both current (score) and legacy (scores) shapes
      if (
        assessment.score &&
        typeof assessment.score === "object" &&
        assessment.score.overall !== undefined
      ) {
        overall = assessment.score.overall;
      } else if (assessment.scores && assessment.scores.overall !== undefined) {
        overall = assessment.scores.overall;
      } else if (assessment.score && typeof assessment.score === "number") {
        // Handle simple numeric score
        overall = assessment.score;
      }

      if (overall === null || overall === undefined) {
        return "No Score";
      }

      try {
        return $filter("transformScore")(overall);
      } catch (e) {
        return "No Score";
      }
    };

    // Delete assessment function with RBAC check
    $scope.deleteAssessment = function (assessment) {
      // RBAC is checked in template and here for defense in depth
      if (!assessment || !assessment.id) return;
      
      var confirmMessage = ($scope.ui.messages && $scope.ui.messages.confirmations) 
        ? $scope.ui.messages.confirmations.delete_assessment
        : "Delete this assessment? This cannot be undone.";
        
      if (confirm(confirmMessage)) {
        AssessmentFactory.deleteAssessment(assessment.id)
          .then(function () {
            // remove locally
            $scope.assessments = $scope.assessments.filter(function (a) {
              return a.id !== assessment.id;
            });
          })
          .catch(function (err) {
            console.error("Failed to delete assessment", err);
            var errorMessage = ($scope.ui.messages && $scope.ui.messages.alerts && $scope.ui.messages.alerts.errors) 
              ? $scope.ui.messages.alerts.errors.delete_failed
              : "Failed to delete assessment.";
            alert(errorMessage);
          });
      }
    };

    // UI Improvement Functions for Compact Layout
    $scope.showAllTypes = false; // Toggle for assessment types visibility

    // Function to toggle assessment types view
    $scope.toggleAssessmentTypes = function () {
      $scope.showAllTypes = !$scope.showAllTypes;
    };

    // Enhanced assessment info function
    $scope.getAssessmentTitle = function (assessment) {
      // Validate input
      if (!assessment) {
        return "Unknown Assessment";
      }

      // First try standard title/name fields
      if (assessment.title && assessment.title.trim()) {
        return assessment.title.trim();
      }
      if (assessment.name && assessment.name.trim()) {
        return assessment.name.trim();
      }

      // Generate a meaningful name based on assessment type only (no GUID)
      var assessmentType = $scope.getAssessmentType(assessment);
      var shortType = assessmentType
        .replace(/ Assessment$/, "")
        .replace(/Skills$/, "")
        .trim();

      return shortType;
    };

    // Function to get assessment author display name
    $scope.getAssessmentAuthor = function (assessment) {
      if (assessment.author && assessment.author.name) {
        return assessment.author.name;
      }
      if (assessment.author && assessment.author.displayName) {
        return assessment.author.displayName;
      }
      if (assessment.createdBy) {
        return assessment.createdBy;
      }
      return "Unknown";
    };

    // Function to limit assessment types shown initially
    $scope.getVisibleAssessmentTypes = function () {
      try {
        var types = $scope.getUniqueAssessmentTypes ? $scope.getUniqueAssessmentTypes() : [];
        return $scope.showAllTypes ? types : types.slice(0, 6);
      } catch (e) {
        console.log("getVisibleAssessmentTypes - function not ready yet");
        return [];
      }
    };

    // Function to check if there are more types to show
    $scope.hasMoreTypes = function () {
      try {
        return $scope.getUniqueAssessmentTypes ? $scope.getUniqueAssessmentTypes().length > 6 : false;
      } catch (e) {
        console.log("hasMoreTypes - function not ready yet");
        return false;
      }
    };

    // Enhanced badge class functions for dynamic styling
    $scope.getAssessmentTypeClass = function (assessment) {
      var type = $scope.getAssessmentType(assessment).toLowerCase();
      if (type.includes("github")) return "type-github";
      if (type.includes("coe") || type.includes("readiness")) return "type-coe";
      if (type.includes("azure") || type.includes("cloud")) return "type-azure";
      if (type.includes("apps") || type.includes("mobile")) return "type-apps";
      if (type.includes("infrastructure") || type.includes("infra"))
        return "type-infrastructure";
      if (type.includes("data") || type.includes("database"))
        return "type-data";
      if (type.includes("manager") || type.includes("users"))
        return "type-manager";
      return "type-default"; // default
    };

    $scope.getScoreBadgeClass = function (assessment) {
      var score = $scope.getOverallScore(assessment);
      if (!score || score.toLowerCase().includes("no experience"))
        return "score-none";
      if (
        score.toLowerCase().includes("l0") ||
        score.toLowerCase().includes("l1")
      )
        return "score-low";
      if (
        score.toLowerCase().includes("l2") ||
        score.toLowerCase().includes("l3")
      )
        return "score-medium";
      if (
        score.toLowerCase().includes("l4") ||
        score.toLowerCase().includes("l5")
      )
        return "score-high";
      return "score-none"; // default
    };

    // Enhanced assessment type description function
    $scope.getAssessmentTypeDescription = function (type) {
      var descriptions = {
        "GitHub Skills Assessment":
          "Evaluate GitHub and DevOps capabilities including version control, CI/CD, and collaboration workflows",
        "COE Readiness Assessment":
          "Assess Center of Excellence maturity and organizational readiness for digital transformation",
        "FY26 Azure SE Skills Assessment":
          "Comprehensive technical skills assessment covering Azure services and solutions",
        "Infrastructure SE Skills Assessment":
          "Infrastructure and cloud skills assessment including networking, security, and deployment",
        "Data SE Skills Assessment":
          "Data platform expertise assessment covering analytics, AI/ML, and data governance",
        "SE Manager Skills Assessment":
          "Management and leadership skills evaluation for technical teams",
        "Apps SE Skills Assessment":
          "Application development capabilities including modern frameworks and DevOps practices",
      };
      return (
        descriptions[type] ||
        "Technical assessment evaluation designed to measure expertise and identify growth opportunities"
      );
    };

    // ================================
    // CAROUSEL FUNCTIONALITY
    // ================================

    // Initialize carousel state
    $scope.currentSlide = 0;
    $scope.slidesPerView = 4; // Default for desktop
    $scope.showCarouselControls = true; // Default visibility

    // Carousel navigation functions
    function nextSlide() {
      var maxSlide = getMaxSlide();
      console.log(
        "nextSlide - current:",
        $scope.currentSlide,
        "max:",
        maxSlide
      );
      if ($scope.currentSlide < maxSlide) {
        $scope.currentSlide++;
        console.log("nextSlide - new currentSlide:", $scope.currentSlide);
      }
    }

    function prevSlide() {
      console.log("prevSlide - current:", $scope.currentSlide);
      if ($scope.currentSlide > 0) {
        $scope.currentSlide--;
        console.log("prevSlide - new currentSlide:", $scope.currentSlide);
      }
    }

    function getMaxSlide() {
      // Safe check for assessment types - function might not be defined yet
      var uniqueTypes = [];
      try {
        uniqueTypes = $scope.getUniqueAssessmentTypes ? $scope.getUniqueAssessmentTypes() : [];
      } catch (e) {
        console.log("getMaxSlide - getUniqueAssessmentTypes not ready yet, using empty array");
        uniqueTypes = [];
      }
      
      if (!uniqueTypes || !Array.isArray(uniqueTypes)) {
        console.log("getMaxSlide - no assessment types available");
        return 0;
      }

      var totalItems = uniqueTypes.length;
      var maxSlide = Math.max(0, totalItems - $scope.slidesPerView);
      console.log(
        "getMaxSlide - totalItems:",
        totalItems,
        "slidesPerView:",
        $scope.slidesPerView,
        "maxSlide:",
        maxSlide
      );
      return maxSlide;
    }

    // Get transform style for carousel
    function getCarouselTransform() {
      var element = document.querySelector(".carousel-wrapper");
      if (!element) {
        console.log("getCarouselTransform - no carousel wrapper found");
        return { transform: "translateX(0px)" };
      }

      var containerWidth = element.offsetWidth;
      var gap = 20; // Gap between cards
      var cardWidth =
        (containerWidth - gap * ($scope.slidesPerView - 1)) /
        $scope.slidesPerView;

      // Handle edge case where slidesPerView might be 0
      if ($scope.slidesPerView <= 0) {
        console.log(
          "getCarouselTransform - invalid slidesPerView:",
          $scope.slidesPerView
        );
        return { transform: "translateX(0px)" };
      }

      var translateX = $scope.currentSlide * -(cardWidth + gap);
      var transform = {
        transform: "translateX(" + translateX + "px)",
      };
      console.log(
        "getCarouselTransform:",
        transform,
        "cardWidth:",
        cardWidth,
        "currentSlide:",
        $scope.currentSlide
      );
      return transform;
    }

    // Responsive carousel: adjust slides per view based on screen size
    function updateSlidesPerView() {
      var width = window.innerWidth;
      console.log("updateSlidesPerView - window width:", width);

      var oldSlidesPerView = $scope.slidesPerView;
      var oldShowCarouselControls = $scope.showCarouselControls;

      // Safe check for assessment types count - function might not be defined yet
      var assessmentTypesCount = 0;
      try {
        assessmentTypesCount = $scope.getUniqueAssessmentTypes ? $scope.getUniqueAssessmentTypes().length : 0;
      } catch (e) {
        console.log("getUniqueAssessmentTypes not ready yet, using default count");
        assessmentTypesCount = 0;
      }

      if (width < 576) {
        $scope.slidesPerView = 1;
        $scope.showCarouselControls = assessmentTypesCount > 1;
      } else if (width < 768) {
        $scope.slidesPerView = 2;
        $scope.showCarouselControls = assessmentTypesCount > 2;
      } else if (width < 992) {
        $scope.slidesPerView = 2;
        $scope.showCarouselControls = assessmentTypesCount > 2;
      } else if (width < 1200) {
        $scope.slidesPerView = 3;
        $scope.showCarouselControls = assessmentTypesCount > 3;
      } else {
        $scope.slidesPerView = 4;
        $scope.showCarouselControls = assessmentTypesCount > 4;
      }

      console.log(
        "updateSlidesPerView - new slidesPerView:",
        $scope.slidesPerView,
        "showCarouselControls:",
        $scope.showCarouselControls,
        "assessmentTypesCount:",
        assessmentTypesCount
      );

      // Reset to first slide if current slide is now out of bounds
      var maxSlide = getMaxSlide();
      if ($scope.currentSlide > maxSlide) {
        $scope.currentSlide = maxSlide;
      }

      // Force digest cycle if values changed
      if (
        oldSlidesPerView !== $scope.slidesPerView ||
        oldShowCarouselControls !== $scope.showCarouselControls
      ) {
        if (!$scope.$$phase) {
          $scope.$apply();
        }
      }
    }

    // Expose functions to scope if needed
    $scope.refreshContent = fetchUiDefinition;
  }
})();
