(function() {
    'use strict';

    angular
        .module('app')
        .controller('AssessmentReviewController', AssessmentReviewController);

    AssessmentReviewController.$inject = ['$scope', '$http', '$log', '$routeParams', '$window', '$location', '$filter', 'SchemaFactory', 'AssessmentFactory'];
    function AssessmentReviewController($scope, $http, $log, $routeParams, $window, $location, $filter, SchemaFactory, AssessmentFactory) {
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

            getData();
            sharePage();
            setupDebugMode();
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
            return 'Assessment';
        };

        $scope.getOverallScoreLabel = function() {
            if (!$scope.assessment || !$scope.assessment.score) return 'No Score';
            var val = $scope.assessment.score.overall;
            try {
                return $filter('transformScore')(val);
            } catch (e) {
                return 'No Score';
            }
        };

        $scope.getSectionScoreLabel = function(sectionName) {
            if (!$scope.assessment || !$scope.assessment.score) return 'No Score';
            var v = $scope.assessment.score[sectionName];
            try { return $filter('transformScore')(v); } catch (e) { return 'No Score'; }
        };

        $scope.sendEmail = function(nameOrType, url) {
            var subject = 'Assessment for ' + (nameOrType || 'Group');
            var link = "mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent('Assessment is available at ' + url);
            $window.location.href = link;
        };

        $scope.printPage = function() {
            // open new window directed at the print page
            $window.open($location.absUrl() + '/print');
        };

        $scope.deleteAssessment = function(id) {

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

            // check if the scores object is larger than only 1
            // old assessments only supported overall
            // new assessments support section level scoring
            if ($scope.assessment && $scope.assessment.score && _.size($scope.assessment.score) > 1) {
                $scope.sectionScores = true;
            } else {
                $scope.sectionScores = undefined;
            }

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