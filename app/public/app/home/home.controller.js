(function() {
    'use strict';

    angular
        .module('app')
        .controller('HomeController', HomeController);

    HomeController.$inject = ['$scope', '$http', '$rootScope', '$location', '$filter', 'AssessmentFactory'];

    function HomeController($scope, $http, $rootScope, $location, $filter, AssessmentFactory) {
        console.log('HomeController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.assessments = [];

        // Initialize controller
        activate();

        function activate() {
            console.log('HomeController - Starting activation');
            fetchUiDefinition();
            loadAssessments();
        }

        function fetchUiDefinition() {
            console.log('HomeController - Fetching UI definition from API');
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
                        title: 'Assessment Center',
                        description: 'Welcome to the Multi-Assessment Platform',
                        instructions: 'Choose from multiple assessment types including COE, GitHub Skills, and DevOps assessments',
                        table: {
                            title: 'Your Assessments',
                            columns: [
                                { key: 'assessmentType', label: 'Assessment Type' },
                                { key: 'created', label: 'Assessment Date' },
                                { key: 'author', label: 'Performed By' },
                                { key: 'score', label: 'Score' }
                            ],
                            emptyText: 'No assessments found. Create your first assessment!'
                        },
                        actions: {
                            newAssessmentLink: { text: 'Create a new assessment', route: '#/assessments/new' }
                        },
                        loading: { text: 'Loading assessment data' }
                    };
                });
        }

        function loadAssessments() {
            console.log('HomeController - Loading assessments');
            const userUpn = $rootScope.userInfo && $rootScope.userInfo.profile ? $rootScope.userInfo.profile.upn : 'test@example.com';
            console.log('HomeController - Using UPN:', userUpn);
            
            AssessmentFactory.getMyAssessments(userUpn)
                .then(function(assessments) {
                    console.log('HomeController - Assessments loaded:', assessments.length);
                    console.log('HomeController - Assessments data:', assessments);
                    $scope.assessments = assessments;
                    $scope.loading = false;
                })
                .catch(function(error) {
                    console.error('HomeController - Failed to load assessments:', error);
                    $scope.error = 'Failed to load assessments';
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

        // Assessment type display function (handles both new and legacy data)
        $scope.getAssessmentTypeDisplay = function(assessment) {
            console.log('getAssessmentTypeDisplay called with:', assessment);
            
            // New format: assessment has assessmentType object with title
            if (assessment.assessmentType && assessment.assessmentType.title) {
                return assessment.assessmentType.title;
            }
            // Alternative new format: assessment has assessmentType object with name
            if (assessment.assessmentType && assessment.assessmentType.name) {
                return assessment.assessmentType.name;
            }
            // Assessment title field
            if (assessment.assessmentTitle) {
                return assessment.assessmentTitle;
            }
            // Simple assessment format: assessment has type field
            if (assessment.type) {
                // Capitalize the type for better display
                return assessment.type.charAt(0).toUpperCase() + assessment.type.slice(1);
            }
            // Legacy format: assessment has group field
            if (assessment.group) {
                return assessment.group;
            }
            // Default fallback
            return 'Unknown Assessment Type';
        };

        // Get unique assessment types for overview cards
        $scope.getUniqueAssessmentTypes = function() {
            if (!$scope.assessments || $scope.assessments.length === 0) {
                return [];
            }
            
            const types = new Set();
            $scope.assessments.forEach(function(assessment) {
                const typeDisplay = $scope.getAssessmentTypeDisplay(assessment);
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
                return $scope.getAssessmentTypeDisplay(assessment) === type;
            }).length;
        };

        // Get icon for assessment type
        $scope.getAssessmentTypeIcon = function(type) {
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

        // Get description for assessment type
        $scope.getAssessmentTypeDescription = function(type) {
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

        // Delete assessment function (replace duplicate)
        $scope.deleteAssessment = function(assessment) {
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
