(function() {
    'use strict';

    angular
        .module('app')
        .controller('AssessmentDashboardController', AssessmentDashboardController);

    AssessmentDashboardController.$inject = ['$scope', '$http', '$log', '$location', '$q', 'rbacService', 'msalAuthService'];

    function AssessmentDashboardController($scope, $http, $log, $location, $q, rbacService, authService) {
        console.log('AssessmentDashboardController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.availableAssessments = [];
        $scope.myAssessments = [];
        $scope.selectedCategory = '';
        $scope.rbac = { initializing: true }; // placeholder until RBAC loaded
        $scope.inProgressAssessments = [];
        $scope.completedAssessments = [];
        
        // Initialize controller
        activate();

        function activate() {
            console.log('AssessmentDashboardController - Starting activation');
            fetchUiDefinition();
            initializeSecurity().then(function(){
                loadAvailableAssessments();
                loadMyAssessments();
            }).catch(function(err){
                console.error('AssessmentDashboardController - Security init failed (continuing with limited UI):', err);
                loadAvailableAssessments();
                loadMyAssessments();
            });
        }

        function initializeSecurity(){
            // Mirror pattern used in other controllers (home/topnav) but simplified
            if(!authService || !rbacService){
                console.warn('AssessmentDashboardController - authService or rbacService missing; RBAC disabled');
                $scope.rbac = { canViewAssessment: true }; // permissive fallback for basic view
                return $q.resolve();
            }
            console.log('AssessmentDashboardController - Initializing auth & RBAC');
            return authService.initialize()
                .then(function(){
                    return rbacService.initialize();
                })
                .then(function(){
                    $scope.rbac = {
                        canManageUsers: rbacService.canManageUsers(),
                        canDeleteAssessment: rbacService.canDeleteAssessment(),
                        canCreateAssessment: rbacService.canCreateAssessment(),
                        canEditAssessment: rbacService.canEditAssessment(),
                        canExportData: rbacService.canExportData(),
                        canViewAssessment: rbacService.canViewAssessment(),
                        userRoles: rbacService.getUserRoles(),
                        privilegeLevel: rbacService.getUserPrivilegeLevel(),
                        initializing: false
                    };
                    console.log('AssessmentDashboardController - RBAC permissions:', $scope.rbac);
                })
                .catch(function(err){
                    console.error('AssessmentDashboardController - RBAC init error:', err);
                    // Graceful degraded permissions (view only)
                    $scope.rbac = { canViewAssessment: true, initializing: false };
                });
        }

        function fetchUiDefinition() {
            // Load multiple UI definition files including common ones
            $q.all([
                $http.get('/api/ui/assessment-dashboard'),
                $http.get('/api/ui/messages-common'),
                $http.get('/api/ui/branding-common'),
                $http.get('/api/ui/table-common')
            ])
                .then(function(responses) {
                    console.log('AssessmentDashboardController - UI API responses received');
                    $scope.ui = responses[0].data;
                    $scope.ui.messages = responses[1].data;
                    $scope.ui.branding = responses[2].data;
                    $scope.ui.table = responses[3].data;
                    $scope.loading = false;
                })
                .catch(function(error) {
                    console.error('Failed to fetch UI definition:', error);
                    // Comprehensive fallback UI data including common messages
                    $scope.ui = {
                        title: 'Assessment Dashboard',
                        description: 'Discover and take assessments to evaluate your organization\'s maturity',
                        messages: {
                            alerts: {
                                errors: {
                                    start_assessment_failed: 'Failed to start assessment. Please try again.',
                                    delete_failed: 'Failed to delete assessment'
                                }
                            },
                            confirmations: {
                                delete_assessment_dashboard: 'Are you sure you want to delete this assessment?'
                            }
                        },
                        branding: {
                            page_titles: {
                                dashboard: 'Assessment Dashboard'
                            }
                        },
                        subtitle: 'Choose from available assessments below',
                        sections: {
                            available: {
                                title: 'Available Assessments',
                                description: 'Start a new assessment to evaluate different aspects of your organization'
                            },
                            inProgress: {
                                title: 'In Progress',
                                description: 'Continue working on assessments you\'ve started'
                            },
                            completed: {
                                title: 'Completed Assessments',
                                description: 'Review your completed assessments and track progress over time'
                            }
                        }
                    };
                    $scope.loading = false;
                });
        }

        function loadAvailableAssessments() {
            $http.get('/api/assessment-types?status=published')
                .then(function(response) {
                    $scope.availableAssessments = response.data;
                    console.log('Loaded available assessments:', $scope.availableAssessments);
                })
                .catch(function(error) {
                    console.error('Error loading available assessments:', error);
                    $scope.error = 'Failed to load available assessments';
                });
        }

    function loadMyAssessments() {
            $http.get('/api/assessment-instances')
                .then(function(response) {
                    $scope.myAssessments = response.data;
                    
                    // Separate into in-progress and completed
                    $scope.inProgressAssessments = $scope.myAssessments.filter(function(assessment) {
                        var pct = assessment.progress && assessment.progress.percentComplete;
                        var isCompleteByProgress = typeof pct === 'number' && pct >= 100;
                        return !isCompleteByProgress && (assessment.status === 'draft' || assessment.status === 'in-progress');
                    });

                    $scope.completedAssessments = $scope.myAssessments.filter(function(assessment) {
                        var pct = assessment.progress && assessment.progress.percentComplete;
                        var isCompleteByProgress = typeof pct === 'number' && pct >= 100;
                        return isCompleteByProgress || assessment.status === 'completed' || assessment.status === 'submitted';
                    });
                    
                    console.log('Loaded my assessments:', $scope.myAssessments);
                })
                .catch(function(error) {
                    console.error('Error loading my assessments:', error);
                    $scope.error = 'Failed to load your assessments';
                });
        }

        // Scope functions
        // Deep link to new-assessment flow with pre-selected type (id/slug)
        $scope.goToNewAssessment = function(assessmentType) {
            if(!assessmentType){
                console.error('AssessmentDashboardController.goToNewAssessment: no assessmentType provided');
                return;
            }
            var candidates = [
                assessmentType.typeKey,
                assessmentType.assessmentTypeKey,
                assessmentType.key,
                assessmentType.slug,
                assessmentType.shortName,
                assessmentType.id // last resort
            ].filter(Boolean);

            var key = null;
            for(var i=0;i<candidates.length;i++) {
                var c = candidates[i];
                if(typeof c === 'string' && c.toLowerCase().indexOf('dev-instance-') === 0) {
                    continue; // skip values that look like instance ids
                }
                key = c;
                break;
            }

            if(!key){
                console.error('AssessmentDashboardController.goToNewAssessment: could not resolve a safe key from object', assessmentType);
                return;
            }
            $log.info('Navigating to deep link new assessment for key', key);
            $location.path('/assessments/new/' + encodeURIComponent(key));
        };

        $scope.continueAssessment = function(assessment) {
            if(!$scope.rbac.canViewAssessment){
                return alert('You do not have permission to view this assessment.');
            }
            $location.path('/assessments/' + assessment.id);
        };

        $scope.viewAssessment = function(assessment) {
            if(!$scope.rbac.canViewAssessment){
                return alert('You do not have permission to view this assessment.');
            }
            $location.path('/assessments/' + assessment.id + '/review');
        };

        $scope.deleteAssessment = function(assessment) {
            const confirmMessage = $scope.ui.messages.confirmations.delete_assessment_dashboard || 'Are you sure you want to delete this assessment?';
            if (confirm(confirmMessage)) {
                $http.delete('/api/assessment-instances/' + assessment.id)
                    .then(function() {
                        // Remove from local arrays
                        $scope.inProgressAssessments = $scope.inProgressAssessments.filter(a => a.id !== assessment.id);
                        $scope.completedAssessments = $scope.completedAssessments.filter(a => a.id !== assessment.id);
                        $scope.myAssessments = $scope.myAssessments.filter(a => a.id !== assessment.id);
                        
                        $log.info('Assessment deleted:', assessment.id);
                    })
                    .catch(function(error) {
                        console.error('Error deleting assessment:', error);
                        alert($scope.ui.messages.alerts.errors.delete_failed || 'Failed to delete assessment');
                    });
            }
        };

        $scope.filterByCategory = function() {
            // This would typically filter the available assessments
            // For now, we'll just reload them
            loadAvailableAssessments();
        };

        $scope.getProgressWidth = function(assessment) {
            return assessment.progress ? assessment.progress.percentComplete + '%' : '0%';
        };

        $scope.getProgressClass = function(assessment) {
            if (!assessment.progress) return 'progress-bar-info';
            
            const percent = assessment.progress.percentComplete;
            if (percent >= 100) return 'progress-bar-success';
            if (percent >= 75) return 'progress-bar-info';
            if (percent >= 50) return 'progress-bar-warning';
            return 'progress-bar-danger';
        };

        $scope.formatDate = function(dateString) {
            if (!dateString) return 'Not set';
            return moment(dateString).fromNow();
        };

        $scope.formatDuration = function(minutes) {
            if (!minutes) return 'Quick assessment';
            if (minutes < 60) return minutes + ' minutes';
            const hours = Math.floor(minutes / 60);
            const remainingMinutes = minutes % 60;
            return hours + 'h ' + (remainingMinutes > 0 ? remainingMinutes + 'm' : '');
        };

        // Add proper score calculation function like other controllers
        $scope.getAssessmentScore = function(assessment) {
            if (!assessment) return 'No Score';
            
            var overall = null;
            
            // Support both current (score) and legacy (scores) shapes, but treat 0 as "not calculated"  
            if (assessment.score && assessment.score.overall !== undefined && assessment.score.overall !== null && assessment.score.overall !== 0) {
                overall = assessment.score.overall;
            } else if (assessment.scores && assessment.scores.overall !== undefined && assessment.scores.overall !== null && assessment.scores.overall !== 0) {
                overall = assessment.scores.overall;
            } else if (assessment.assessment) {
                // Calculate score from assessment values if stored score is 0/null
                var values = [];
                Object.keys(assessment.assessment).forEach(function(sectionName) {
                    var sectionData = assessment.assessment[sectionName];
                    if (sectionData && sectionData.value !== undefined && sectionData.value !== null) {
                        values.push(sectionData.value);
                    }
                });
                if (values.length > 0) {
                    overall = values.reduce(function(sum, val) { return sum + val; }, 0) / values.length;
                }
            }
            
            if (overall === null || overall === undefined) return 0;
            
            return overall;  // Return numeric value for filter
        };

        $scope.getCategoryIcon = function(category) {
            const icons = {
                governance: 'fa-shield',
                technical: 'fa-cogs',
                process: 'fa-sitemap',
                compliance: 'fa-check-circle',
                security: 'fa-lock',
                training: 'fa-graduation-cap',
                maturity: 'fa-chart-line'
            };
            return icons[category] || 'fa-clipboard-list';
        };

        $scope.getCategoryColor = function(category) {
            const colors = {
                governance: '#5cb85c',
                technical: '#5bc0de',
                process: '#f0ad4e',
                compliance: '#d9534f',
                security: '#337ab7',
                training: '#9f7aea',
                maturity: '#ff6b35'
            };
            return colors[category] || '#007cba';
        };

        // Expose functions to scope if needed
        $scope.refreshContent = function() {
            loadAvailableAssessments();
            loadMyAssessments();
        };
    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = AssessmentDashboardController;
    }

})();
