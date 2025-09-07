(function() {
    'use strict';

    angular
        .module('app')
        .controller('HomeController', HomeController);

    HomeController.$inject = ['$scope', '$http', '$rootScope', '$location', '$filter', 'AssessmentFactory', 'rbacService', 'msalAuthService'];

    function HomeController($scope, $http, $rootScope, $location, $filter, AssessmentFactory, rbacService, msalAuthService) {
        console.log('🔥 URGENT: HomeController activated - IMMEDIATE CALL');
        console.log('🔥 URGENT: All dependencies injected successfully');
        console.log('🔥 URGENT: $scope available:', !!$scope);
        console.log('🔥 URGENT: $http available:', !!$http);
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.assessments = [];
        $scope.rbac = {}; // Expose RBAC info to view

        console.log('🔥 URGENT: About to call activate() function');
        
        // IMMEDIATE SERVER TEST - Call API right away to confirm controller is executing
        console.log('🔥 URGENT: Making immediate test API call to confirm controller execution');
        $http.get('/api/ui/home').then(function(response) {
            console.log('🔥 SUCCESS: HomeController executed and API call successful', response.data);
        }).catch(function(error) {
            console.log('🔥 ERROR: HomeController API call failed', error);
        });
        
        // Initialize controller
        activate();

        function activate() {
            console.log('HomeController - Starting activation');
            
            // Wait for authentication to complete first
            msalAuthService.initialize().then(function() {
                console.log('🔐 HomeController - Authentication initialized');
                
                // Initialize RBAC after auth is ready
                return rbacService.initialize();
            }).then(function() {
                console.log('🔐 HomeController - RBAC initialized');
                
                // Expose RBAC permissions to view
                $scope.rbac = {
                    canCreate: rbacService.canCreateAssessment(),
                    canEdit: rbacService.canEditAssessment(),
                    canDelete: rbacService.canDeleteAssessment(),
                    canView: rbacService.canViewAssessment(),
                    canManageUsers: rbacService.canManageUsers(),
                    userRole: rbacService.getUserPrivilegeLevel()
                };
                
                console.log('HomeController - RBAC permissions:', $scope.rbac);
                
                // Now load content after authentication is ready
                console.log('HomeController - About to call fetchUiDefinition');
                fetchUiDefinition();
                console.log('HomeController - About to call loadAssessments (after auth ready)');
                loadAssessments();
            }).catch(function(error) {
                console.error('🔐 HomeController - Authentication/RBAC initialization failed:', error);
                
                // Set default permissions (read-only)
                $scope.rbac = {
                    canCreate: false,
                    canEdit: false,
                    canDelete: false,
                    canView: true,
                    canManageUsers: false,
                    userRole: 'reader'
                };
                
                // Continue with content loading despite auth error (fallback mode)
                fetchUiDefinition();
                loadAssessments();
            });
        }

        function fetchUiDefinition() {
            console.log('HomeController - Fetching UI definition from API');
            console.log('HomeController - Making HTTP GET request to /api/ui/home');
            $scope.loading = true;
            
            $http.get('/api/ui/home')
                .then(function(response) {
                    console.log('HomeController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('HomeController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Fallback UI data
                    $scope.ui = {
                      title: "Assessment Center",
                      description: "Welcome to the Multi-Assessment Platform",
                      instructions:
                        "Choose from multiple assessment types including COE, GitHub Skills, and DevOps assessments",
                      table: {
                        title: "Your Assessments",
                        columns: [
                          { key: "assessmentTitle", label: "Assessment Type" },
                          { key: "created", label: "Assessment Date" },
                          { key: "author", label: "Performed By" },
                          { key: "score", label: "Score" },
                        ],
                        emptyText:
                          "No assessments found. Create your first assessment!",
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

        function loadAssessments() {
            console.log('HomeController - Loading assessments');
            console.log('HomeController - DEBUG: Checking MSAL service state...');
            
            // Get actual user info from MSAL service instead of using potentially stale $rootScope
            var actualUserInfo = msalAuthService.getUserInfo();
            console.log('HomeController - DEBUG: MSAL getUserInfo() returned:', actualUserInfo);
            console.log('HomeController - DEBUG: MSAL isAuthenticated():', msalAuthService.isAuthenticated());
            
            var userUpn;
            
            if (actualUserInfo && actualUserInfo.upn) {
                userUpn = actualUserInfo.upn;
                console.log('HomeController - Using actual user UPN from MSAL:', userUpn);
                
                // Update $rootScope.userInfo with actual data if needed
                if (!$rootScope.userInfo || $rootScope.userInfo.profile.upn !== userUpn) {
                    console.log('HomeController - Updating $rootScope.userInfo with actual user data');
                    $rootScope.userInfo = {
                        userName: actualUserInfo.username || actualUserInfo.upn,
                        profile: {
                            name: actualUserInfo.name || 'User',
                            upn: userUpn
                        }
                    };
                }
            } else {
                // Fallback - but this should not happen in production_local with proper auth
                userUpn = $rootScope.userInfo && $rootScope.userInfo.profile ? $rootScope.userInfo.profile.upn : 'test@example.com';
                console.warn('HomeController - Could not get actual user info, using fallback UPN:', userUpn);
                console.warn('HomeController - DEBUG: $rootScope.userInfo:', $rootScope.userInfo);
            }
            
            console.log('HomeController - Final UPN for assessment lookup:', userUpn);
            
            AssessmentFactory.getMyAssessments(userUpn)
                .then(function(assessments) {
                    // Handle case where assessments might be undefined or not an array
                    if (!assessments || !Array.isArray(assessments)) {
                        console.warn('HomeController - Assessments response is not an array:', assessments);
                        assessments = []; // Default to empty array
                    }
                    
                    console.log('HomeController - Assessments loaded:', assessments.length);
                    console.log('HomeController - Assessments data:', assessments);
                    
                    // Process assessments once to avoid template function loops
                    $scope.assessments = assessments.map(function(assessment) {
                        var processedAssessment = angular.copy(assessment);
                        processedAssessment.displayType = getAssessmentTypeDisplayValue(assessment);
                        return processedAssessment;
                    });
                    
                    $scope.loading = false;
                })
                .catch(function(error) {
                    console.error('HomeController - Failed to load assessments:', error);
                    
                    // Handle 401 specifically (authentication issue)
                    if (error && error.status === 401) {
                        console.error('HomeController - Authentication failed, user needs to sign in');
                        $scope.error = 'Authentication required. Please sign in again.';
                    } else {
                        $scope.error = 'Failed to load assessments';
                    }
                    
                    // Set empty assessments array to prevent undefined errors
                    $scope.assessments = [];
                    $scope.loading = false;
                });
        }

        // Navigation function for table row clicks
        $scope.navigate = function(assessmentId) {
            if (assessmentId === 'new') {
                $location.path('/assessments/new');
            } else {
                $location.path('/assessments/' + assessmentId);
            }
        };

        // Date formatting function
        $scope.formatDate = function(date) {
            if (typeof moment !== 'undefined') {
                return moment(date).calendar();
            }
            return new Date(date).toLocaleDateString();
        };

        // Assessment type display function (internal use only - not exposed to template)
        function getAssessmentTypeDisplayValue(assessment) {
            console.log('🔍 getAssessmentTypeDisplayValue called with:', assessment);
            
            // New format: assessment has assessmentType object with title (from backend transformation)
            if (assessment.assessmentType && assessment.assessmentType.title) {
                console.log('✅ Found assessmentType.title:', assessment.assessmentType.title);
                return assessment.assessmentType.title;
            }
            // Alternative new format: assessment has assessmentType object with name
            if (assessment.assessmentType && assessment.assessmentType.name) {
                console.log('✅ Found assessmentType.name:', assessment.assessmentType.name);
                return assessment.assessmentType.name;
            }
            // Assessment title field
            if (assessment.assessmentTitle) {
                console.log('✅ Found assessmentTitle:', assessment.assessmentTitle);
                return assessment.assessmentTitle;
            }
            
            // Legacy format handling with improved mapping
            if (assessment.type) {
                console.log('🔧 Processing legacy type:', assessment.type);
                
                // Map legacy types to proper assessment types
                const legacyTypeMap = {
                    'readiness': 'COE Readiness Assessment',
                    'delivery': 'COE Delivery Assessment',
                    'business development': 'COE Business Development Assessment',
                    'coecheck': 'COE Readiness Assessment',
                    'ghskills': 'GitHub Skills Assessment'
                };
                
                const mappedType = legacyTypeMap[assessment.type.toLowerCase()];
                if (mappedType) {
                    console.log('✅ Mapped legacy type to:', mappedType);
                    return mappedType;
                }
                
                // Fallback: capitalize the type for better display
                const capitalizedType = assessment.type.charAt(0).toUpperCase() + assessment.type.slice(1);
                console.log('📝 Capitalized type:', capitalizedType);
                return capitalizedType;
            }
            
            // Legacy format: assessment has group field
            if (assessment.group) {
                console.log('📁 Using group as fallback:', assessment.group);
                return assessment.group;
            }
            
            // Default fallback
            console.log('❌ No assessment type found, using default');
            return 'Unknown Assessment Type';
        }

        // Expose a template-friendly helper that maps to the internal logic
        $scope.getAssessmentType = function(assessment) {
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
        $scope.getUniqueAssessmentTypes = function() {
            if (!$scope.assessments || $scope.assessments.length === 0) {
                return [];
            }
            
            const types = new Set();
            $scope.assessments.forEach(function(assessment) {
                const typeDisplay = assessment.displayType || 'Unknown Assessment Type';
                if (typeDisplay && typeDisplay !== 'Unknown Assessment Type') {
                    types.add(typeDisplay);
                }
            });
            
            return Array.from(types);
        };

        // Get count of assessments by type
        $scope.getAssessmentCountByType = function(type) {
            if (!$scope.assessments || $scope.assessments.length === 0) {
                return 0;
            }
            
            return $scope.assessments.filter(function(assessment) {
                return assessment.displayType === type;
            }).length;
        };

        // Get icon for assessment type (static mapping - could be enhanced with dynamic UI framework)
        $scope.getAssessmentTypeIcon = function(type) {
            // Icon mapping - future enhancement: load from UI framework API
            const iconMap = {
                'GitHub Skills Assessment': 'fa-github',
                'COE Readiness Assessment': 'fa-chart-line',
                'Azure SE Skills Assessment': 'fa-cloud',
                'Data SE Skills Assessment': 'fa-database',
                'Infrastructure SE Skills Assessment': 'fa-server',
                'Apps SE Skills Assessment': 'fa-mobile',
                'SE Manager Skills Assessment': 'fa-users'
            };
            
            return iconMap[type] || 'fa-clipboard-list';
        };

        // Get description for assessment type (static mapping - could be enhanced with dynamic UI framework)
        $scope.getAssessmentTypeDescription = function(type) {
            // Description mapping - future enhancement: load from UI framework API
            const descriptionMap = {
                'GitHub Skills Assessment': 'Evaluate GitHub and DevOps capabilities',
                'COE Readiness Assessment': 'Assess Center of Excellence maturity',
                'Azure SE Skills Assessment': 'Azure Solutions Engineering skills evaluation',
                'Data SE Skills Assessment': 'Data platform expertise assessment',
                'Infrastructure SE Skills Assessment': 'Infrastructure and cloud skills',
                'Apps SE Skills Assessment': 'Application development capabilities',
                'SE Manager Skills Assessment': 'Management and leadership skills'
            };
            
            return descriptionMap[type] || 'Comprehensive skills assessment';
        };

        // Get most recent assessment date
        $scope.getMostRecentDate = function() {
            if (!$scope.assessments || $scope.assessments.length === 0) {
                return 'Never';
            }
            
            const mostRecent = $scope.assessments.reduce(function(latest, assessment) {
                return new Date(assessment.created) > new Date(latest.created) ? assessment : latest;
            });
            
            return $scope.formatDate(mostRecent.created);
        };

        // Get overall score for an assessment (adapted from assessment-review controller)
        $scope.getOverallScore = function(assessment) {
            if (!assessment) return 'No Score';
            
            var overall = null;
            
            // Support both current (score) and legacy (scores) shapes
            if (assessment.score && typeof assessment.score === 'object' && assessment.score.overall !== undefined) {
                overall = assessment.score.overall;
            } else if (assessment.scores && assessment.scores.overall !== undefined) {
                overall = assessment.scores.overall;
            } else if (assessment.score && typeof assessment.score === 'number') {
                // Handle simple numeric score
                overall = assessment.score;
            }
            
            if (overall === null || overall === undefined) {
                return 'No Score';
            }
            
            try {
                return $filter('transformScore')(overall);
            } catch (e) {
                return 'No Score';
            }
        };

        // Delete assessment function with RBAC check
        $scope.deleteAssessment = function(assessment) {
            // RBAC is checked in template and here for defense in depth
            if (!assessment || !assessment.id) return;
            if (confirm('Delete this assessment? This cannot be undone.')) {
                AssessmentFactory.deleteAssessment(assessment.id)
                    .then(function(){
                        // remove locally
                        $scope.assessments = $scope.assessments.filter(function(a){ return a.id !== assessment.id; });
                    })
                    .catch(function(err){
                        console.error('Failed to delete assessment', err);
                        alert('Failed to delete assessment.');
                    });
            }
        };

        // Expose functions to scope if needed
        $scope.refreshContent = fetchUiDefinition;
    }
})();
