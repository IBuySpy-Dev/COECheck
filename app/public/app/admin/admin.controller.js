(function() {
    'use strict';

    angular
        .module('app')
        .controller('AdminController', AdminController);

    AdminController.$inject = ['$scope', '$http', '$log', '$location', 'BootstrapModal', 'AssessmentFactory', 'AssessmentTypeFactory', 'rbacService'];
    function AdminController($scope, $http, $log, $location, BootstrapModal, AssessmentFactory, AssessmentTypeFactory, rbacService) {
        console.log('AdminController activated');
        
        $scope.ui = {};
        $scope.loading = true;
        $scope.error = null;
        $scope.loadingAssessments = true;
        $scope.loadingAssessmentTypes = true;
        $scope.rbac = {}; // Expose RBAC info to view

        // Initialize controller
        activate();

        ////////////////

        function activate() {
            console.log('AdminController - Starting activation');
            
            // Initialize RBAC first, then check permissions
            rbacService.initialize().then(function() {
                console.log('🔐 AdminController - RBAC initialized');
                
                // Check if user can access admin features
                if (!rbacService.canManageUsers()) {
                    console.log('🔐 AdminController - User lacks admin permissions, redirecting');
                    $scope.error = $scope.ui?.messages?.alerts?.errors?.admin_permission_denied || 'You do not have permission to access the admin panel. Admin role required.';
                    $scope.loading = false;
                    return;
                }
                
                // User has admin access, expose RBAC capabilities to view
                $scope.rbac = {
                    canManageUsers: rbacService.canManageUsers(),
                    canDeleteAssessment: rbacService.canDeleteAssessment(),
                    canCreateAssessment: rbacService.canCreateAssessment(),
                    canEditAssessment: rbacService.canEditAssessment(),
                    canExportData: rbacService.canExportData(),
                    userRoles: rbacService.getUserRoles(),
                    privilegeLevel: rbacService.getUserPrivilegeLevel()
                };
                
                console.log('🔐 AdminController - User RBAC permissions:', $scope.rbac);
                
                // Continue with normal admin initialization
                fetchUiDefinition();
                loadAssessments();
                loadAssessmentTypes();
            }).catch(function(error) {
                console.error('🔐 AdminController - RBAC initialization failed:', error);
                $scope.error = $scope.ui?.messages?.alerts?.errors?.security_init_failed || 'Failed to initialize security. Please try again.';
                $scope.loading = false;
            });
        }

        function fetchUiDefinition() {
            console.log('AdminController - Fetching UI definition from API');
            $scope.loading = true;
            
            // Load multiple UI definition files including all common ones
            Promise.all([
                fetch("/api/ui/messages-common").then(response => response.json()),
                fetch("/api/ui/branding-common").then(response => response.json()),
                fetch("/api/ui/table-common").then(response => response.json()),
                fetch("/api/ui/page-header-common").then(response => response.json()),
                fetch("/api/ui/assessment-types-ui").then(response => response.json()),
                $http.get('/api/ui/admin')
            ])
                .then(function(responses) {
                    console.log('AdminController - UI API responses received');
                    // Responses: [messages, branding, table, pageHeader, assessmentTypes, admin]
                    $scope.ui = responses[5].data; // admin specific data
                    $scope.ui.messages = responses[0];
                    $scope.ui.branding = responses[1];
                    $scope.ui.table = responses[2];
                    $scope.ui.pageHeader = responses[3];
                    $scope.ui.assessmentTypes = responses[4];
                    $scope.loading = false;
                    $scope.error = null;
                    $scope.$apply(); // Ensure Angular digest cycle runs
                })
                .catch(function(error) {
                    console.error('AdminController - Failed to fetch UI definition:', error);
                    $scope.error = $scope.ui?.messages?.alerts?.errors?.load_failed || 'Failed to load content';
                    $scope.loading = false;
                    
                    // Comprehensive fallback UI data including all common files structure
                    $scope.ui = {
                        title: 'Admin',
                        subtitle: 'Administration Panel',
                        description: 'Manage groups, assessments, and system settings',
                        messages: {
                            alerts: {
                                errors: {
                                    load_failed: 'Failed to load data. Please refresh the page.',
                                    admin_permission_denied: 'You do not have permission to access the admin panel. Admin role required.',
                                    security_init_failed: 'Failed to initialize security. Please try again.'
                                }
                            },
                            loading: {
                                default: 'Loading...',
                                admin_data: 'Loading administration data...'
                            }
                        },
                        branding: {
                            appName: 'COECheck',
                            tagline: 'Azure Center of Excellence Assessment Tool',
                            companyName: 'Microsoft',
                            page_titles: {
                                admin: 'Administration Panel'
                            }
                        },
                        table: {
                            headers: { name: 'Name', actions: 'Actions' },
                            emptyState: 'No data available'
                        },
                        pageHeader: {
                            defaultTitle: 'Administration Panel',
                            navigation: { home: 'Home', dashboard: 'Dashboard' }
                        },
                        assessmentTypes: {
                            default: 'General Assessment'
                        },
                        groups: {
                            title: 'Groups',
                            addButton: {
                                text: 'Add a New Group',
                                icon: 'fa-plus'
                            },
                            table: {
                                headers: ['Name', 'Edit', 'Delete']
                            }
                        },
                        assessments: {
                            title: 'Assessments',
                            table: {
                                headers: ['Title', 'Author', 'Created', 'Group', 'Delete']
                            }
                        },
                        loading: {
                            groups: 'Loading groups...',
                            assessments: 'Loading assessments...'
                        }
                    };
                    $scope.$apply(); // Ensure Angular digest cycle runs
                });
        }

        function loadAssessments() {
            getAssessments();
        }

        function getData() {
            getAssessments();
        }

        function getAssessments() {
            AssessmentFactory.getAssessments().then(function(results) {
                console.log('Retrieved assessment data');
                // store the results in the scope
                $scope.assessments = results;
                // hide loading indicator
                $scope.loadingAssessments = false;
            });
        }

        function loadAssessmentTypes() {
            $scope.loadingAssessmentTypes = true;
            AssessmentTypeFactory.getData().then(function(results) {
                console.log('Retrieved assessment types data:', results);
                $scope.assessmentTypes = results;
                $scope.loadingAssessmentTypes = false;
            }).catch(function(error) {
                console.error('Error loading assessment types:', error);
                $scope.loadingAssessmentTypes = false;
            });
        }

        // Assessment Type Management Functions
        $scope.setDefaultAssessmentType = function(assessmentType) {
            AssessmentTypeFactory.setDefaultType(assessmentType.id).then(function() {
                console.log('Set default assessment type:', assessmentType.title);
                // Refresh the list
                loadAssessmentTypes();
            }).catch(function(error) {
                console.error('Error setting default assessment type:', error);
            });
        };

        $scope.toggleAssessmentTypeStatus = function(assessmentType) {
            const updatedType = {
                ...assessmentType,
                isActive: !assessmentType.isActive
            };
            
            AssessmentTypeFactory.updateAssessmentType(assessmentType.id, updatedType).then(function() {
                console.log('Toggled assessment type status:', assessmentType.title);
                // Refresh the list
                loadAssessmentTypes();
            }).catch(function(error) {
                console.error('Error toggling assessment type status:', error);
            });
        };

        // Existing functions preserved
        $scope.formatDate = function(date) {
            return moment(date).calendar();
        };
        
        $scope.navigateAssessment = function (id) {
            $location.path('/assessments/' + id);
        };

        // Expose functions to scope if needed
        $scope.refreshContent = fetchUiDefinition;

    }

    // Export for testing
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = AdminController;
    }

})();