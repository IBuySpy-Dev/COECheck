(function() {
    'use strict';

    angular
        .module('app')
        .controller('AssessmentTypesController', AssessmentTypesController);

    AssessmentTypesController.$inject = ['$scope', '$http', '$log', '$location', '$q', 'BootstrapModal'];

    function AssessmentTypesController($scope, $http, $log, $location, $q, BootstrapModal) {
        console.log('AssessmentTypesController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.assessmentTypes = [];
        $scope.selectedCategory = '';
        $scope.selectedStatus = '';
        
        // Filter options
        $scope.categories = [
            { value: '', label: 'All Categories' },
            { value: 'governance', label: 'Governance' },
            { value: 'technical', label: 'Technical' },
            { value: 'process', label: 'Process' },
            { value: 'compliance', label: 'Compliance' },
            { value: 'security', label: 'Security' }
        ];
        
        $scope.statuses = [
            { value: '', label: 'All Statuses' },
            { value: 'draft', label: 'Draft' },
            { value: 'published', label: 'Published' },
            { value: 'archived', label: 'Archived' }
        ];

        // Initialize controller
        activate();

        function activate() {
            console.log('AssessmentTypesController - Starting activation');
            fetchUiDefinition();
            loadAssessmentTypes();
        }

        function fetchUiDefinition() {
            console.log('AssessmentTypesController - Fetching UI definition from API');
            $scope.loading = true;
            
            // Load multiple UI definition files including common ones using AngularJS $q.all
            $q.all([
                $http.get('/api/ui/assessment-types'),
                $http.get('/api/ui/messages-common'),
                $http.get('/api/ui/branding-common'),
                $http.get('/api/ui/table-common')
            ])
                .then(function(responses) {
                    console.log('AssessmentTypesController - UI API responses received');
                    $scope.ui = responses[0].data;
                    $scope.ui.messages = responses[1].data;
                    $scope.ui.branding = responses[2].data;
                    $scope.ui.table = responses[3].data;
                    $scope.loading = false;
                    $scope.error = null;
                })
                .catch(function(error) {
                    console.error('AssessmentTypesController - Failed to fetch UI definition:', error);
                    $scope.error = 'Failed to load content';
                    $scope.loading = false;
                    
                    // Comprehensive fallback UI data including common messages
                    $scope.ui = {
                        title: 'Assessment Types Management',
                        description: 'Create, edit, and manage different types of assessments',
                        subtitle: 'Assessment Type Administration',
                        messages: {
                            alerts: {
                                errors: {
                                    publish_failed: 'Failed to publish assessment type'
                                },
                                info: {
                                    already_published: 'Assessment type is already published'
                                },
                                success: {
                                    published: 'Assessment type published successfully'
                                }
                            },
                            confirmations: {
                                publish_assessment_type: 'Are you sure you want to publish this assessment type? Once published, it will be available to all users.'
                            }
                        },
                        branding: {
                            page_titles: {
                                assessment_types: 'Assessment Types Management'
                            }
                        },
                        actions: {
                            createNew: {
                                text: 'Create New Assessment Type',
                                icon: 'fa-plus',
                                class: 'btn-primary'
                            },
                            refresh: {
                                text: 'Refresh',
                                icon: 'fa-refresh'
                            }
                        },
                        table: {
                            title: 'Assessment Types',
                            columns: [
                                { key: 'name', label: 'Name' },
                                { key: 'category', label: 'Category' },
                                { key: 'version', label: 'Version' },
                                { key: 'status', label: 'Status' },
                                { key: 'publishedDate', label: 'Published' },
                                { key: 'actions', label: 'Actions' }
                            ],
                            emptyText: 'No assessment types found'
                        },
                        loading: {
                            text: 'Loading assessment types...'
                        },
                        filters: {
                            category: 'Filter by Category',
                            status: 'Filter by Status'
                        }
                    };
                });
        }

        function loadAssessmentTypes() {
            const params = new URLSearchParams();
            if ($scope.selectedCategory) params.append('category', $scope.selectedCategory);
            if ($scope.selectedStatus) params.append('status', $scope.selectedStatus);
            params.append('includeAnalytics', 'true');
            
            $http.get('/api/assessment-types?' + params.toString())
                .then(function(response) {
                    $scope.assessmentTypes = response.data;
                    console.log('Loaded assessment types:', $scope.assessmentTypes);
                })
                .catch(function(error) {
                    console.error('Error loading assessment types:', error);
                    $scope.error = 'Failed to load assessment types';
                });
        }

        // Scope functions
        $scope.createNewAssessmentType = function() {
            const modalInstance = BootstrapModal.open({
                templateUrl: '/app/admin/assessment-types/create-assessment-type.modal.html',
                controller: 'CreateAssessmentTypeModalController',
                size: 'lg'
            });

            modalInstance.result.then(function(newAssessmentType) {
                $scope.assessmentTypes.push(newAssessmentType);
                $log.info('New assessment type created:', newAssessmentType);
            }, function() {
                $log.info('Create assessment type modal dismissed');
            });
        };

        $scope.editAssessmentType = function(assessmentType) {
            const modalInstance = BootstrapModal.open({
                templateUrl: '/app/admin/assessment-types/edit-assessment-type.modal.html',
                controller: 'EditAssessmentTypeModalController',
                size: 'lg',
                resolve: {
                    assessmentType: function() {
                        return angular.copy(assessmentType);
                    }
                }
            });

            modalInstance.result.then(function(updatedAssessmentType) {
                // Update the assessment type in the list
                const index = $scope.assessmentTypes.findIndex(at => at.id === updatedAssessmentType.id);
                if (index !== -1) {
                    $scope.assessmentTypes[index] = updatedAssessmentType;
                }
                $log.info('Assessment type updated:', updatedAssessmentType);
            }, function() {
                $log.info('Edit assessment type modal dismissed');
            });
        };

        $scope.publishAssessmentType = function(assessmentType) {
            if (assessmentType.status === 'published') {
                alert($scope.ui.messages.alerts.info.already_published || 'Assessment type is already published');
                return;
            }

            const confirmMessage = $scope.ui.messages.confirmations.publish_assessment_type || 'Are you sure you want to publish this assessment type? Once published, it will be available to all users.';
            if (confirm(confirmMessage)) {
                $http.post('/api/assessment-types/' + assessmentType.typeKey + '/publish')
                    .then(function(response) {
                        assessmentType.status = 'published';
                        assessmentType.publishedDate = new Date().toISOString();
                        alert($scope.ui.messages.alerts.success.published || 'Assessment type published successfully');
                        $log.info('Assessment type published:', response.data);
                    })
                    .catch(function(error) {
                        console.error('Error publishing assessment type:', error);
                        alert($scope.ui.messages.alerts.errors.publish_failed || 'Failed to publish assessment type');
                    });
            }
        };

        $scope.viewAnalytics = function(assessmentType) {
            $location.path('/admin/assessment-types/' + assessmentType.typeKey + '/analytics');
        };

        $scope.duplicateAssessmentType = function(assessmentType) {
            const modalInstance = BootstrapModal.open({
                templateUrl: '/app/admin/assessment-types/duplicate-assessment-type.modal.html',
                controller: 'DuplicateAssessmentTypeModalController',
                size: 'lg',
                resolve: {
                    sourceAssessmentType: function() {
                        return assessmentType;
                    }
                }
            });

            modalInstance.result.then(function(newAssessmentType) {
                $scope.assessmentTypes.push(newAssessmentType);
                $log.info('Assessment type duplicated:', newAssessmentType);
            });
        };

        $scope.filterByCategory = function() {
            loadAssessmentTypes();
        };

        $scope.filterByStatus = function() {
            loadAssessmentTypes();
        };

        $scope.refreshAssessmentTypes = function() {
            loadAssessmentTypes();
        };

        $scope.formatDate = function(dateString) {
            if (!dateString) return 'Not set';
            return moment(dateString).format('MMM DD, YYYY');
        };

        $scope.getStatusClass = function(status) {
            switch (status) {
                case 'published': return 'label-success';
                case 'draft': return 'label-warning';
                case 'archived': return 'label-default';
                default: return 'label-info';
            }
        };

        $scope.getCategoryIcon = function(category) {
            switch (category) {
                case 'governance': return 'fa-shield';
                case 'technical': return 'fa-cogs';
                case 'process': return 'fa-sitemap';
                case 'compliance': return 'fa-check-circle';
                case 'security': return 'fa-lock';
                default: return 'fa-clipboard-list';
            }
        };

        // Expose functions to scope if needed
        $scope.refreshContent = fetchUiDefinition;
    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = AssessmentTypesController;
    }

})();
