(function () {
    'use strict';

    angular
        .module('app')
        .controller('NewAssessmentController', NewAssessmentController);

    NewAssessmentController.$inject = ['$scope', '$http', '$rootScope', '$window', '$location', '$log', 'GroupFactory', 'SchemaFactory', 'AssessmentFactory', 'BootstrapModal'];
    function NewAssessmentController($scope, $http, $rootScope, $window, $location, $log, GroupFactory, SchemaFactory, AssessmentFactory, BootstrapModal) {
            console.log('NewAssessmentController activated');
            
            $scope.ui = {};
            $scope.loading = true;
            $scope.error = null;

            activate();
        
            ////////////////
        
            function activate() {
                console.log('NewAssessmentController - Starting activation');
                fetchUiDefinition();
                
                $scope.loadingGroups = true;
                
                $log.info('NewAssessmentController activated');

                // instantiate object to hold assessment values
                $scope.newAssessment = {
                    assessment: {}
                };

                // retrieve rubric data
                getData();

                // setup debug mode
                setupDebugMode();
            }

            function fetchUiDefinition() {
                console.log('NewAssessmentController - Fetching UI definition from API');
                $scope.loading = true;
                
                $http.get('/api/ui/new-assessment')
                    .then(function(response) {
                        console.log('NewAssessmentController - UI API response received:', response.data);
                        $scope.ui = response.data;
                        $scope.loading = false;
                        $scope.error = null;
                    })
                    .catch(function(error) {
                        console.error('NewAssessmentController - Failed to fetch UI definition:', error);
                        $scope.error = 'Failed to load content';
                        $scope.loading = false;
                        
                        // Fallback UI data
                        $scope.ui = {
                            title: 'Create a New Assessment',
                            titleWithGroup: 'Creating a New Assessment for {group}',
                            description: 'Complete this assessment to evaluate your organization\'s readiness',
                            groupSelection: {
                                title: 'Select a Group',
                                placeholder: 'Type to search for groups...',
                                helpText: 'Choose the group this assessment is for'
                            },
                            navigation: {
                                backText: 'Back',
                                nextText: 'Next',
                                submitText: 'Submit Assessment'
                            },
                            loading: {
                                groups: 'Loading groups...',
                                schema: 'Loading assessment schema...'
                            }
                        };
                    });
            }

            $scope.answer = function (section, group, answer) {
            
                // store the selected answer in the scope
                // check first if value exists for toggle behavior
                if ($scope.newAssessment.assessment[section][group].title == answer.title) {
                
                    // a value exists, clear the object
                    $scope.newAssessment.assessment[section][group] = {};

                }
                else {
                
                    // a value does not exist for this option
                    // add the selected value to newAssessment object
                    $scope.newAssessment.assessment[section][group] = answer;

                }

            };

            $scope.submitAssessment = function () {
            
                // create a new assessment with the Assessment Factory
                AssessmentFactory.createAssessment($scope.newAssessment).then(function (response) {

                    $log.log('Finished posting new assessment');

                    // redirect user to the review assessment page
                    $location.path("assessments/" + response.id);

                });

            };

            $scope.cancelAssessment = function () {
                $window.location = '/#/home';
            };

            $scope.calculateAverage = function () {
            
                // define a spot in the model to hold scores
                $scope.newAssessment.score = {};
            
                // calculate the overall average
                calculateAverageOverall();
                            
                // loop through each of the sections and pass to parsing functions
                $.each($scope.newAssessment.assessment, function (section, sectionValues) {

                    calculateAverageSection(section, sectionValues);

                });

            };

            $scope.selectGroup = function (group) {
                console.log('selectGroup called with:', group);
                $scope.newAssessment.group = group.title;
                console.log('newAssessment.group set to:', $scope.newAssessment.group);
                console.log('newAssessment object:', $scope.newAssessment);
                console.log('rubricData available:', !!$scope.rubricData);
                console.log('rubricData.values available:', $scope.rubricData ? !!$scope.rubricData.values : false);
                console.log('Should show grid:', !!($scope.newAssessment.group && $scope.rubricData && $scope.rubricData.values));
            };

            $scope.selectGroupNew = function () {
                alert('Coming Soon');
            };

            $scope.$watch('groupTypeahead', function (val) {
                if (val === "") {
                    setupNewAssessmentObject();
                }
            });

            $scope.openNewGroupModal = function () {

                var modalInstance = BootstrapModal.open({
                    templateUrl: '/app/layout/modal/group-new/group-new.modal.html',
                    controller: 'GroupNewModalController',
                    size: 'sm'
                });

                modalInstance.result.then(function (newGroup) {
                    $scope.newAssessment.group = newGroup.title;
                    $scope.groupTypeahead = newGroup.title;
                }, function () {
                    $log.info('Modal dismissed at: ' + new Date());
                });

            };

            function getData() {
                // loading indicator already set in activate()
                console.log('getData() called');

                // get all Groups
                GroupFactory.getData().then(function (results) {
                
                    // store data in scope
                    $scope.groups = results;
                    console.log('Groups loaded:', $scope.groups);

                    // hide loading indicator
                    $scope.loadingGroups = false;

                });
            
                // get rubric questions
                SchemaFactory.getData().then(function (results) {

                    console.log('SchemaFactory raw response:', results);
                    console.log('Response type:', typeof results);
                    console.log('Is array:', Array.isArray(results));

                    // The API now returns a single schema object directly
                    $scope.rubricData = results;
                    console.log('Schema loaded:', $scope.rubricData);
                    console.log('Schema values exist:', $scope.rubricData ? !!$scope.rubricData.values : 'NO RUBRIC DATA');
                    
                    if ($scope.rubricData && $scope.rubricData.values) {
                        console.log('Schema sections available:', Object.keys($scope.rubricData.values));
                    }

                    setupNewAssessmentObject();

                }).catch(function(error) {
                    console.error('Error loading schema:', error);
                });

            }

            function setupNewAssessmentObject() {         

                console.log('setupNewAssessmentObject called');
                console.log('rubricData in setup:', $scope.rubricData);
                console.log('rubricData.values:', $scope.rubricData ? $scope.rubricData.values : 'NO RUBRIC DATA');
                console.log('userInfo from rootScope:', $rootScope.userInfo);

                // Exit early if rubricData is not loaded
                if (!$scope.rubricData || !$scope.rubricData.values) {
                    console.log('Exiting setupNewAssessmentObject - rubricData not ready');
                    return;
                }

                // Ensure userInfo is available, provide defaults if not
                var userInfo = $rootScope.userInfo || {
                    userName: 'dev.user@example.com',
                    profile: {
                        name: 'Development User',
                        upn: 'dev.user@example.com'
                    }
                };

                // instantiate an object to hold a new assessment
                $scope.newAssessment = {
                    version: $scope.rubricData.version,
                    author: {
                        userName: userInfo.userName,
                        name: userInfo.profile.name,
                        upn: userInfo.profile.upn
                    },
                    created: new Date().toISOString(),
                    assessment: {},
                    deleted: false
                };
            
                console.log('Initial newAssessment object created:', $scope.newAssessment);

                // scaffold out a JSON object for a new assessment
                // loop through each section and then subgroup, establishing objects for each 
                $.each($scope.rubricData.values, function (i, obj) {

                    console.log('Processing section:', i, 'with data:', obj);
                    $scope.newAssessment.assessment[i] = {};

                    $.each(obj, function (j, obj2) {
                        console.log('  Processing group:', j, 'with data:', obj2);
                        $scope.newAssessment.assessment[i][j] = {};
                    });

                });

                console.log('Final newAssessment structure:', $scope.newAssessment);

            }

            function calculateAverageSection(section, sectionValues) {

                // calculates an average for a particular section
                        
                var sectionAnswers = [];
                var sectionSum = 0;

                $.each(sectionValues, function (group, groupValue) {
                    
                    // push all values to the array to calculate an overall score
                    if (groupValue.value >= 0) {
                        sectionAnswers.push(groupValue.value);
                    }

                });

                // calculate a sum of all values
                for (var i = 0; i < sectionAnswers.length; i++) {
                    sectionSum += parseInt(sectionAnswers[i]);
                }
            
                // calculate an average with the sum and number of values
                var sectionScore = +(sectionSum / sectionAnswers.length).toFixed(2);
            
                //if (isNaN(sectionScore)) {}
                $scope.newAssessment.score[section] = sectionScore;

            }

            function calculateAverageOverall() {
            
                // calculates the overall average for the entire assessment
            
                var overallAnswers = [];
                var sum = 0;

                $.each($scope.newAssessment.assessment, function (section, sectionValues) {

                    $.each(sectionValues, function (group, groupValue) {
                    
                        // push all values to the array to calculate an overall score
                        if (groupValue.value >= 0) {
                            overallAnswers.push(groupValue.value);
                        }

                    });

                });
            
                // calculate a sum of all values
                for (var i = 0; i < overallAnswers.length; i++) {
                    sum += parseInt(overallAnswers[i]);
                }
            
                // calculate an average with the sum and number of values
                var scoreOverall = +(sum / overallAnswers.length).toFixed(2);
            
                // update the newAssessment object
                $scope.newAssessment.score.overall = scoreOverall;

            }

            function setupDebugMode() {

                if ($location.search().debug) {
                    $scope.debug = true;
                    console.info('Debug mode initiated');
                    console.log('Debug mode variables:', {
                        groups: $scope.groups,
                        rubricData: $scope.rubricData,
                        newAssessment: $scope.newAssessment
                    });
                }

            }

            // Expose functions to scope if needed
            $scope.refreshContent = fetchUiDefinition;
        }

        // Export for testing
        if (typeof module !== 'undefined' && module.exports) {
            module.exports = NewAssessmentController;
        }
        
})();