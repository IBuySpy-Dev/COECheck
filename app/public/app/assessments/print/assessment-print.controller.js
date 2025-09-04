(function() {
    'use strict';

    angular
        .module('app')
        .controller('AssessmentPrintController', AssessmentPrintController);
// UI framework with comprehensive fallback - loads from API or defaults to prevent showing wrong content
    AssessmentPrintController.$inject = ['$scope', '$http', '$log', '$routeParams', '$window', '$location', 'SchemaFactory', 'AssessmentFactory'];
    function AssessmentPrintController($scope, $http, $log, $routeParams, $window, $location, SchemaFactory, AssessmentFactory) {
        console.log('AssessmentPrintController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;

        activate();

        ////////////////

        function activate() {
            console.log('AssessmentPrintController - Starting activation');
            fetchUiDefinition();
            
            $log.info('AssessmentPrintController activated');

            getData();
        }

        function fetchUiDefinition() {
            console.log('AssessmentPrintController - Fetching UI definition from API');
            $scope.loading = true;
            
            $http.get('/api/ui/assessment-print')
                .then(function(response) {
                    console.log('AssessmentPrintController - UI API response received:', response.data);
                    $scope.ui = response.data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('AssessmentPrintController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Fallback UI data
                    $scope.ui = {
                        title: 'Assessment Print View',
                        header: {
                            companyName: 'Microsoft 365 Center of Excellence',
                            assessmentTitle: 'Assessment Summary Report',
                            dateLabel: 'Generated on:'
                        },
                        sections: {
                            detailsTitle: 'Assessment Details',
                            scoresTitle: 'Maturity Scores by Section',
                            recommendationsTitle: 'Detailed Recommendations'
                        },
                        labels: {
                            group: 'Group',
                            created: 'Created',
                            author: 'Author',
                            overallScore: 'Overall Score',
                            comment: 'Comment'
                        },
                        loading: {
                            text: 'Preparing print view...'
                        }
                    };
                });
        }

        $scope.date = function() {
            return moment().format('M/D/YYYY');
        };

        $scope.getAssessmentTypeDisplay = function(assessment) {
            if (!assessment) return 'Assessment';
            if (assessment.assessmentType && (assessment.assessmentType.title || assessment.assessmentType.name)) {
                return assessment.assessmentType.title || assessment.assessmentType.name;
            }
            if (assessment.assessmentTitle) return assessment.assessmentTitle;
            if (assessment.type) return assessment.type.charAt(0).toUpperCase() + assessment.type.slice(1);
            return 'Assessment';
        };

        $scope.formatMaturity = function(value) {

            var formattedMaturityLevel = null;

            switch (value) {
                case 1:
                    formattedMaturityLevel = 'Basic';
                    break;
                case 2:
                    formattedMaturityLevel = 'Standardized';
                    break;
                case 3:
                    formattedMaturityLevel = 'Advanced';
                    break;
                case 4:
                    formattedMaturityLevel = 'Dynamic';
                    break;
            }

            return formattedMaturityLevel;

        };

        function getData() {

            $scope.loading = true;

            SchemaFactory.getData().then(function(results) {

                $scope.rubricData = results;

            });

            AssessmentFactory.getAssessment($routeParams.id).then(function(result) {

                $scope.assessment = result;
                $scope.loading = false;
                toggleScores();
                
                // pop the print dialog after a brief pause
                setTimeout(function() {
                    $window.print();
                }, 3000);

            });

        }

        function toggleScores() {

            // check if the scores object is larger than only 1
            // old assessments only supported overall
            // new assessments support section level scoring
            if (_.size($scope.assessment.score) > 1) {
                $scope.sectionScores = true;
            }

        }

    }
})();