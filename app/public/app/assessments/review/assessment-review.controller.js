(function() {
    'use strict';

    angular
        .module('app')
        .controller('AssessmentReviewController', AssessmentReviewController);

    AssessmentReviewController.$inject = ['$scope', '$http', '$log', '$routeParams', '$window', '$location', 'SchemaFactory', 'AssessmentFactory'];
    function AssessmentReviewController($scope, $http, $log, $routeParams, $window, $location, SchemaFactory, AssessmentFactory) {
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

        $scope.sendEmail = function(groupName, url) {
            var link = "mailto:?subject=COE Assessment for " + escape(groupName) + "&body=Assessment is available at " + escape(url);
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
            if (_.size($scope.assessment.score) > 1) {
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