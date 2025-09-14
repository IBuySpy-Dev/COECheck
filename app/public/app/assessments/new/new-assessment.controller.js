(function () {
    'use strict';

    angular
        .module('app')
        .controller('NewAssessmentController', NewAssessmentController);

        NewAssessmentController.$inject = ['$scope', '$http', '$rootScope', '$window', '$location', '$routeParams', '$log', 'SchemaFactory', 'AssessmentFactory', 'AssessmentTypeFactory', 'BootstrapModal', 'ScoringService'];
    function NewAssessmentController($scope, $http, $rootScope, $window, $location, $routeParams, $log, SchemaFactory, AssessmentFactory, AssessmentTypeFactory, BootstrapModal, ScoringService) {
            console.log('NewAssessmentController activated');
            
            $scope.ui = {};
            $scope.loading = true;
            $scope.error = null;
            $scope.submissionError = null;

            activate();
        
            ////////////////
        
            function activate() {
                console.log('NewAssessmentController - Starting activation');
                fetchUiDefinition();
                
                $scope.loadingAssessmentTypes = true;
                
                $log.info('NewAssessmentController activated');

                // instantiate object to hold assessment values
                $scope.newAssessment = {
                    assessment: {}
                };

                // retrieve assessment types and rubric data
                getData();

                // setup debug mode
                setupDebugMode();
            }

            function fetchUiDefinition() {
                console.log('NewAssessmentController - Fetching UI definition from API');
                $scope.loading = true;
                //TODO: Should not use fetch
                Promise.all([
                    fetch("/api/ui/messages-common").then(response => response.json()),
                    fetch("/api/ui/branding-common").then(response => response.json()),
                    fetch("/api/ui/table-common").then(response => response.json()),
                    fetch("/api/ui/page-header-common").then(response => response.json()),
                    fetch("/api/ui/new-assessment").then(response => response.json())
                ])
                .then(function(responses) {
                    $scope.ui = {
                        messages: responses[0],
                        branding: responses[1], 
                        table: responses[2],
                        pageHeader: responses[3],
                        newAssessment: responses[4]
                    };
                    // Removed legacy fallback level headers injection (canonical UI now defines these)                    
                    $scope.loading = false;
                    $scope.error = null;
                    $scope.$apply();
                })
                .catch(function(error) {
                    console.error('NewAssessmentController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    // Removed comprehensive fallback UI assignment; rely on canonical config/documents definitions only
                    $scope.$apply();
                });
            }

            $scope.answer = function (section, group, answer) {
            
                // Initialize section if it doesn't exist
                if (!$scope.newAssessment.assessment[section]) {
                    $scope.newAssessment.assessment[section] = {};
                }
                
                // Initialize group if it doesn't exist
                if (!$scope.newAssessment.assessment[section][group]) {
                    $scope.newAssessment.assessment[section][group] = {};
                }
            
                // store the selected answer in the scope
                // check first if value exists for toggle behavior
                if ($scope.newAssessment.assessment[section][group].title == answer.title) {
                
                    // a value exists, clear the object
                    $scope.newAssessment.assessment[section][group] = {};
                    
                    // Clean up empty structures
                    $scope.cleanupEmptyAssessmentData();

                }
                else {
                
                    // a value does not exist for this option
                    // add the selected value to newAssessment object
                    $scope.newAssessment.assessment[section][group] = answer;

                }

                // Recalculate after change
                safeCalculateAverage();

            };

            // Simple answer function for GitHub Skills schema structure
            $scope.answerSimple = function (section, answer) {
                console.log('Simple answer for section:', section, 'answer:', answer);
                
                // Initialize assessment section if it doesn't exist
                if (!$scope.newAssessment.assessment[section]) {
                    $scope.newAssessment.assessment[section] = {};
                }
                
                // Toggle behavior: if same answer is selected, clear it
                if ($scope.newAssessment.assessment[section] && 
                    $scope.newAssessment.assessment[section].value === answer.value) {
                    $scope.newAssessment.assessment[section] = {};
                    
                    // Clean up empty structures
                    $scope.cleanupEmptyAssessmentData();
                } else {
                    // Store the selected answer
                    $scope.newAssessment.assessment[section] = answer;
                }
                
                console.log('Updated assessment:', $scope.newAssessment.assessment);
                // Recalculate after change
                safeCalculateAverage();
            };

            // Helper function to clean up empty assessment data structures
            $scope.cleanupEmptyAssessmentData = function() {
                if (!$scope.newAssessment.assessment) return;
                
                // Clean up empty groups and sections
                for (let section in $scope.newAssessment.assessment) {
                    if ($scope.newAssessment.assessment[section]) {
                        const sectionData = $scope.newAssessment.assessment[section];
                        
                        // For complex structure (COE assessments)
                        if (typeof sectionData === 'object' && !sectionData.hasOwnProperty('value')) {
                            // Remove empty group objects
                            for (let group in sectionData) {
                                if (sectionData[group] && typeof sectionData[group] === 'object' && Object.keys(sectionData[group]).length === 0) {
                                    delete sectionData[group];
                                }
                            }
                            
                            // If section is now empty, remove it
                            if (Object.keys(sectionData).length === 0) {
                                delete $scope.newAssessment.assessment[section];
                            }
                        }
                        // For simple structure (GitHub Skills), if empty object, remove it
                        else if (typeof sectionData === 'object' && Object.keys(sectionData).length === 0) {
                            delete $scope.newAssessment.assessment[section];
                        }
                    }
                }
            };

            $scope.submitAssessment = function () {
                
                // Validate that user has made at least one selection
                if (!$scope.hasUserMadeSelections()) {
                    $scope.submissionError = 'Please complete at least one section before submitting the assessment.';
                    return Promise.resolve(); // Return resolved promise for consistency
                }
                
                // Clear any previous submission errors
                $scope.submissionError = null;
            
                // calculate scores before submitting; if scoring fails, continue to attempt submission
                return $scope.calculateAverage()
                    .catch(function(error) {
                        // Handle only scoring errors here and continue
                        console.error('Error calculating scores:', error);
                        $scope.submissionError = 'Failed to calculate scores. Please try again.';
                        return Promise.resolve();
                    })
                    .then(function() {
                        // create a new assessment with the Assessment Factory
                        return AssessmentFactory.createAssessment($scope.newAssessment)
                            .then(function (response) {
                                $log.log('Finished posting new assessment');

                                // redirect user to the review assessment page
                                $location.path("assessments/" + response.id);
                                
                                return response;
                            })
                            .catch(function (error) {
                                // Submission failure
                                $log.error('Failed to submit assessment:', error);
                                $scope.submissionError = 'Failed to submit assessment. Please try again.';
                                throw error; // Re-throw for test consistency
                            });
                    });

            };

            $scope.cancelAssessment = function () {
                $window.location = '/#/home';
            };

            $scope.calculateAverage = function () {
            
                // define a spot in the model to hold scores
                $scope.newAssessment.score = $scope.newAssessment.score || {};
                
                // collect all promises from score calculations
                var promises = [];
            
                // calculate the overall average
                var overallPromise = calculateAverageOverall();
                if (overallPromise) {
                    promises.push(overallPromise);
                }
                            
                // loop through each of the sections and pass to parsing functions
                $.each($scope.newAssessment.assessment, function (section, sectionValues) {
                    var sectionPromise = calculateAverageSection(section, sectionValues);
                    if (sectionPromise) {
                        promises.push(sectionPromise);
                    }
                });
                
                // return a promise that resolves when all calculations are complete
                return Promise.all(promises);

            };

            // Safer wrapper to avoid throwing during digest
            function safeCalculateAverage(){
                try { $scope.calculateAverage(); } catch(e){ console.warn('calculateAverage error suppressed', e); }
            }

            $scope.selectAssessmentType = function (assessmentType) {
                console.log('selectAssessmentType called with:', assessmentType);
                // If already selected, allow toggle collapse/expand without reloading
                if($scope.newAssessment.assessmentType && $scope.newAssessment.assessmentType.id === assessmentType.id){
                    $scope.assessmentTypeGridCollapsed = true; // collapse after confirming selection
                    return; // no change
                }
                
                // Check if user has already made selections and warn before switching
                if ($scope.newAssessment.assessmentType && 
                    $scope.newAssessment.assessmentType.id !== assessmentType.id && 
                    $scope.hasUserMadeSelections()) {
                    
                    // Show confirmation dialog
                    var modalInstance = BootstrapModal.open({
                        templateUrl: 'switchAssessmentTypeModal.html',
                        controller: ['$scope', '$uibModalInstance', function($modalScope, $uibModalInstance) {
                            $modalScope.currentType = $scope.newAssessment.assessmentType.title;
                            $modalScope.newType = assessmentType.title;
                            
                            $modalScope.confirm = function() {
                                $uibModalInstance.close(true);
                            };
                            
                            $modalScope.cancel = function() {
                                $uibModalInstance.dismiss('cancel');
                            };
                        }],
                        size: 'md'
                    });

                    modalInstance.result.then(function (confirmed) {
                        if (confirmed) {
                            // User confirmed, proceed with switch
                            performAssessmentTypeSwitch(assessmentType);
                        }
                        // If cancelled, do nothing (keep current selection)
                    });
                } else {
                    // No existing selections or same type, proceed directly
                    performAssessmentTypeSwitch(assessmentType);
                }
            };

            function performAssessmentTypeSwitch(assessmentType) {
                console.log('Switching to assessment type:', assessmentType);
                $scope.newAssessment.assessmentType = assessmentType;
                $scope.newAssessment.assessmentTypeId = assessmentType.id;
                $scope.newAssessment.assessmentTitle = assessmentType.title;
                // Collapse grid after selection for cleaner workspace
                $scope.assessmentTypeGridCollapsed = true;
                
                // Reset assessment data when switching types
                $scope.newAssessment.assessment = {};
                
                console.log('Assessment type selected:', $scope.newAssessment.assessmentType);
                console.log('Assessment object:', $scope.newAssessment);
                
                // Load the schema for this assessment type
                $scope.loadAssessmentSchema(assessmentType);
            }

            // Helper function to check if user has made any selections
            $scope.hasUserMadeSelections = function() {
                if (!$scope.newAssessment.assessment) {
                    return false;
                }
                
                // Check if any section has any meaningful selections
                for (let section in $scope.newAssessment.assessment) {
                    if ($scope.newAssessment.assessment[section]) {
                        const sectionData = $scope.newAssessment.assessment[section];
                        
                        // For GitHub Skills (simple structure) - check if the section has a value
                        if (sectionData.value !== undefined && sectionData.value !== null && sectionData.value !== '') {
                            return true;
                        }
                        
                        // For COE assessments (complex structure) - check for group selections
                        if (typeof sectionData === 'object' && !sectionData.hasOwnProperty('value')) {
                            for (let group in sectionData) {
                                if (sectionData[group] && typeof sectionData[group] === 'object') {
                                    // Check if the group object has meaningful content (not just empty object)
                                    const hasContent = Object.keys(sectionData[group]).length > 0 && 
                                                     (sectionData[group].value !== undefined || 
                                                      sectionData[group].title !== undefined ||
                                                      Object.keys(sectionData[group]).some(key => sectionData[group][key] !== undefined && sectionData[group][key] !== null));
                                    if (hasContent) {
                                        return true;
                                    }
                                }
                            }
                        }
                    }
                }
                return false;
            };
            //TODO: Remove groups
            $scope.selectGroup = function (group) {
                // Backward compatibility - redirect to assessment type selection
                console.log('selectGroup called (deprecated) with:', group);
                // For now, just select the default assessment type
                if ($scope.assessmentTypes && $scope.assessmentTypes.length > 0) {
                    const defaultType = $scope.assessmentTypes.find(type => type.isDefault) || $scope.assessmentTypes[0];
                    $scope.selectAssessmentType(defaultType);
                }
            };

            $scope.selectGroupNew = function () {
                var comingSoonMessage = ($scope.ui && $scope.ui.messages && $scope.ui.messages.alerts && $scope.ui.messages.alerts.info && $scope.ui.messages.alerts.info.coming_soon) || "Coming Soon";
                alert(comingSoonMessage);
            };

            // Reopen assessment type grid to switch type
            $scope.reopenAssessmentTypeGrid = function(){
                $scope.assessmentTypeGridCollapsed = false;
            };

            $scope.$watch('groupTypeahead', function (val) {
                if (val === "") {
                    setupNewAssessmentObject();
                }
            });
            //TODO: remove gprups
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

                // get available assessment types
                AssessmentTypeFactory.getAvailableTypes().then(function (results) {
                
                    // store data in scope
                    $scope.assessmentTypes = results;
                    console.log('Assessment types loaded:', $scope.assessmentTypes);

                    // hide loading indicator
                    $scope.loadingAssessmentTypes = false;

                    // Don't auto-select default type - let user choose from grid
                    // This ensures they make an explicit choice from the new grid UI
                    console.log('Assessment types ready for user selection:', $scope.assessmentTypes.length, 'types available');

                    // Handle deep link param if provided (id or slug)
                    try {
                        if ($routeParams && $routeParams.assessmentKey) {
                            const keyRaw = $routeParams.assessmentKey.trim();
                            console.log('Deep link assessmentKey detected:', keyRaw);

                            // Normalization helpers
                            const normalize = (s) => (s || '').toString().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9\-]/g, '');
                            const keyNorm = normalize(keyRaw);

                            // Resolution order:
                            // 1. Direct id match
                            // 2. Normalized title match
                            // 3. slug field if exists
                            let matched = $scope.assessmentTypes.find(t => t.id.toLowerCase() === keyRaw.toLowerCase());
                            if (!matched) {
                                matched = $scope.assessmentTypes.find(t => normalize(t.title) === keyNorm);
                            }
                            if (!matched) {
                                matched = $scope.assessmentTypes.find(t => t.slug && normalize(t.slug) === keyNorm);
                            }

                            if (matched) {
                                console.log('Deep link matched assessment type:', matched.id);
                                // Auto-select without confirmation (new session, no answers yet)
                                performAssessmentTypeSwitch(matched);
                            } else {
                                console.warn('No assessment type matched deep link key:', keyRaw);
                            }
                        }
                    } catch (e) {
                        console.error('Error processing deep link assessmentKey:', e);
                    }
                });

                // This will be called when an assessment type is selected
                $scope.loadAssessmentSchema = function(assessmentType) {
                    console.log('Loading schema for assessment type:', assessmentType);
                    
                    // Construct schema path based on assessment type
                    const schemaPath = '/api/schema/' + assessmentType.id;
                    
                    // get rubric questions for the selected assessment type
                    $http.get(schemaPath).then(function (response) {
                        console.log('Schema response for', assessmentType.id, ':', response.data);
                        
                        // The API returns a single schema object directly
                        $scope.rubricData = response.data;
                        console.log('Schema loaded:', $scope.rubricData);
                        console.log('Schema values exist:', $scope.rubricData ? !!$scope.rubricData.values : 'NO RUBRIC DATA');
                        
                        if ($scope.rubricData && $scope.rubricData.values) {
                            console.log('Schema sections available:', Object.keys($scope.rubricData.values));
                        }

                        setupNewAssessmentObject();
                        // Initialize scores after scaffolding
                        safeCalculateAverage();
                    }).catch(function(error) {
                        console.error('Error loading schema for', assessmentType.id, ':', error);
                        // Fallback to default schema
                        SchemaFactory.getData().then(function (results) {
                            $scope.rubricData = results;
                            setupNewAssessmentObject();
                        });
                    });
                };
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
                    ...$scope.newAssessment, // Preserve existing data like assessmentType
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

                // Use configurable scoring service to calculate normalized average
                if (!sectionAnswers || sectionAnswers.length === 0) {
                    // No answers yet; treat as 0 and skip async work
                    $scope.newAssessment.score = $scope.newAssessment.score || {};
                    $scope.newAssessment.score[section] = 0;
                    return Promise.resolve(); // Return resolved promise for consistency
                }

                return ScoringService.getScoringConfig($scope.newAssessment.assessmentTypeId)
                    .then(function(scoringConfig) {
                        var sectionScore = ScoringService.calculateNormalizedAverage(sectionAnswers, scoringConfig);
                        
                        // update the newAssessment object for this section
                        $scope.newAssessment.score[section] = sectionScore;
                        
                        // Apply changes to scope
                        if (!$scope.$$phase) {
                            $scope.$applyAsync();
                        }
                    })
                    .catch(function(error) {
                        console.error('Error calculating section score for', section, ':', error);
                        
                        // Fallback to legacy calculation
                        if (sectionAnswers && sectionAnswers.length) {
                            for (var i = 0; i < sectionAnswers.length; i++) {
                                sectionSum += parseInt(sectionAnswers[i]);
                            }
                            var sectionScore = +(sectionSum / sectionAnswers.length).toFixed(2);
                        } else {
                            var sectionScore = 0;
                        }
                        
                        // Handle Azure SE Skills assessment (L0-L400 scale) - normalize to 0-4 range
                        if ($scope.newAssessment.assessmentTypeId === 'azureseskills') {
                            sectionScore = +(sectionScore / 100).toFixed(2);
                        }
                        
                        $scope.newAssessment.score[section] = sectionScore;
                    });

            }            function calculateAverageOverall() {
            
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
            
                // Use configurable scoring service to calculate normalized average
                if (!overallAnswers || overallAnswers.length === 0) {
                    $scope.newAssessment.score = $scope.newAssessment.score || {};
                    $scope.newAssessment.score.overall = 0;
                    return Promise.resolve(); // Return resolved promise for consistency
                }

                return ScoringService.getScoringConfig($scope.newAssessment.assessmentTypeId)
                    .then(function(scoringConfig) {
                        var scoreOverall = ScoringService.calculateNormalizedAverage(overallAnswers, scoringConfig);
                        
                        // update the newAssessment object
                        $scope.newAssessment.score.overall = scoreOverall;
                        
                        // Apply changes to scope
                        if (!$scope.$$phase) {
                            $scope.$applyAsync();
                        }
                    })
                    .catch(function(error) {
                        console.error('Error calculating overall score:', error);
                        
                        // Fallback to legacy calculation
                        if (overallAnswers && overallAnswers.length) {
                            for (var i = 0; i < overallAnswers.length; i++) {
                                sum += parseInt(overallAnswers[i]);
                            }
                            var scoreOverall = +(sum / overallAnswers.length).toFixed(2);
                        } else {
                            var scoreOverall = 0;
                        }
                        
                        // Handle Azure SE Skills assessment (L0-L400 scale) - normalize to 0-4 range
                        if ($scope.newAssessment.assessmentTypeId === 'azureseskills') {
                            scoreOverall = +(scoreOverall / 100).toFixed(2);
                        }
                        
                        $scope.newAssessment.score.overall = scoreOverall;
                    });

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