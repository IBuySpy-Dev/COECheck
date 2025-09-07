(function() {
    'use strict';

    angular
        .module('app')
        .controller('AssessmentReviewController', AssessmentReviewController);

    AssessmentReviewController.$inject = ['$scope', '$http', '$log', '$routeParams', '$window', '$location', '$filter', 'SchemaFactory', 'AssessmentFactory', 'rbacService'];
    function AssessmentReviewController($scope, $http, $log, $routeParams, $window, $location, $filter, SchemaFactory, AssessmentFactory, rbacService) {
        console.log('AssessmentReviewController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        activate();

        ////////////////

        function activate() {
            console.log('AssessmentReviewController - Starting activation');
            fetchUiDefinition();
            
            $scope.loadingAssessment = true;
            
            $log.info('AssessmentReviewController activated');

            // Initialize RBAC and set permissions
            rbacService.initialize().then(function() {
                console.log('🔐 AssessmentReviewController - RBAC initialized');
                
                // Set up RBAC permissions for the view
                $scope.rbac = {
                    canView: rbacService.canViewAssessment(),
                    canDelete: rbacService.canDeleteAssessment(),
                    canExport: rbacService.canExportData(),
                    userRole: rbacService.getUserPrivilegeLevel()
                };
                
                console.log('AssessmentReviewController - RBAC permissions:', $scope.rbac);
                
                // Proceed with data loading
                getData();
                sharePage();
                setupDebugMode();
            }).catch(function(error) {
                console.error('🔐 AssessmentReviewController - RBAC initialization failed:', error);
                
                // Set default permissions (read-only) as fallback
                $scope.rbac = {
                    canView: true, // Allow viewing by default for graceful degradation
                    canDelete: false,
                    canExport: false,
                    userRole: 'reader'
                };
                
                console.log('AssessmentReviewController - Using fallback RBAC permissions:', $scope.rbac);
                
                // Continue with data loading even if RBAC fails
                getData();
                sharePage();
                setupDebugMode();
            });
        }

        function fetchUiDefinition() {
            console.log('AssessmentReviewController - Fetching UI definition from API');
            $scope.loading = true;
            
            $http.get('/api/ui/assessment-review')
                .then(function(response) {
                    console.log('AssessmentReviewController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('AssessmentReviewController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Fallback UI data
                    $scope.ui = {
                        title: 'Assessment Review',
                        description: 'Review the completed assessment results and recommendations',
                        actions: {
                            print: {
                                text: 'Print',
                                icon: 'fa-print'
                            },
                            email: {
                                text: 'Email',
                                icon: 'fa-envelope'
                            },
                            back: {
                                text: 'Back to Home',
                                route: '#/'
                            }
                        },
                        sections: {
                            scoreTitle: 'Assessment Scores',
                            detailsTitle: 'Assessment Details',
                            recommendationsTitle: 'Recommendations'
                        },
                        loading: {
                            text: 'Loading assessment data...'
                        }
                    };
                });
        }

        $scope.getAssessmentTypeDisplay = function(assessment) {
            if (!assessment) return 'Assessment';
            if (assessment.assessmentType && (assessment.assessmentType.title || assessment.assessmentType.name)) {
                return assessment.assessmentType.title || assessment.assessmentType.name;
            }
            if (assessment.assessmentTitle) return assessment.assessmentTitle;
            if (assessment.type) return assessment.type.charAt(0).toUpperCase() + assessment.type.slice(1);
            // Legacy format: assessment has group field
            if (assessment.group) return assessment.group;
            return 'Assessment';
        };

        $scope.getOverallScoreLabel = function() {
            if (!$scope.assessment) return 'No Score';
            var overall = null;
            // Support both current (score) and legacy (scores) shapes
            if ($scope.assessment.score && $scope.assessment.score.overall !== undefined) {
                overall = $scope.assessment.score.overall;
            } else if ($scope.assessment.scores && $scope.assessment.scores.overall !== undefined) {
                overall = $scope.assessment.scores.overall;
            }
            try {
                return $filter('transformScore')(overall);
            } catch (e) {
                return 'No Score';
            }
        };

        $scope.getSectionScoreLabel = function(sectionName) {
            if (!$scope.assessment) return 'No Score';
            var scores = $scope.assessment.score || $scope.assessment.scores;
            if (!scores) return 'No Score';
            var v = scores[sectionName];
            try { return $filter('transformScore')(v); } catch (e) { return 'No Score'; }
        };

        $scope.sendEmail = function(nameOrType, url) {
            // Check RBAC permission for data export/sharing
            if (!rbacService.canExportData()) {
                console.warn('🔐 AssessmentReviewController - Email action denied: insufficient permissions');
                alert('You do not have permission to share assessment data.');
                return;
            }
            
            var subject = 'Assessment for ' + (nameOrType || 'Group');
            var link = "mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent('Assessment is available at ' + url);
            $window.location.href = link;
        };

        $scope.printPage = function() {
            // open new window directed at the print page
            $window.open($location.absUrl() + '/print');
        };

        $scope.deleteAssessment = function(id) {
            // Check RBAC permission before allowing delete
            if (!rbacService.canDeleteAssessment()) {
                console.warn('🔐 AssessmentReviewController - Delete action denied: insufficient permissions');
                alert('You do not have permission to delete assessments.');
                return;
            }

            if (confirm("Are you sure you would like to delete this assessment?") === true) {

                AssessmentFactory.deleteAssessment(id).then(function() {

                    console.log('Deleted record ' + id);

                    // redirect user back to homepage
                    $location.path('home');

                });

            }
            else {
                console.log('You clicked cancel');
            }

        };

        $scope.formatDate = function(date) {
            // Use a simpler format that's more compatible
            return moment(date).format('MMMM D, YYYY [at] h:mm:ss a');
        };

        function getData() {
            // loading indicator already set in activate()

            SchemaFactory.getData().then(function(results) {

                $scope.rubricData = results;

            });

            AssessmentFactory.getAssessment($routeParams.id).then(function(result) {

                $scope.assessment = result;
                $scope.loading = false;
                toggleScores();

            });

        }

        function sharePage() {

            $scope.shareUrl = $location.absUrl();

        }

        function toggleScores() {
            // Check if there are section-level scores. Support both score and scores shapes.
            var hasSectionScores = false;
            if ($scope.assessment) {
                var scores = $scope.assessment.score || $scope.assessment.scores;
                if (scores && _.size(scores) > 1) {
                    hasSectionScores = true;
                }
            }
            $scope.sectionScores = hasSectionScores ? true : undefined;
        }

        function setupDebugMode() {

            if ($location.search().debug) {
                $scope.debug = true;
                console.info('Debug mode initiated');
            }

        }

    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = AssessmentReviewController;
    }

})();