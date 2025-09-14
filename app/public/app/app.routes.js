(function () {
    'use strict';
    
    angular
        .module('app')
		.config(['$routeProvider', '$locationProvider', function ($routeProvider, $locationProvider) {
        
            // Configure location provider for hash routing (empty prefix)
            $locationProvider.hashPrefix('');
        
            $routeProvider
                .when('/', {
                    templateUrl: 'app/home/home.html',
                    controller: 'HomeController',
                    requiresAuth: false, // TEMPORARY FIX: Bypass auth for debugging in development
                    requiredRoles: ['Assessment.Reader', 'Assessment.Contributor', 'Assessment.Admin'] // Any authenticated user can view home
                })
                .when('/login', {
                    templateUrl: 'app/login/login.html',
                    controller: 'LoginController'
                })
                .when('/assessments/new', {
                    templateUrl: 'app/assessments/new/new-assessment.html',
                    controller: 'NewAssessmentController',
                    requiresAuth: true,
                    requiredRoles: ['Assessment.Contributor', 'Assessment.Admin'] // Only contributors and admins can create
                })
                // Deep link support: allow passing an id or slug to pre-select assessment type
                .when('/assessments/new/:assessmentKey', {
                    templateUrl: 'app/assessments/new/new-assessment.html',
                    controller: 'NewAssessmentController',
                    requiresAuth: true,
                    requiredRoles: ['Assessment.Contributor', 'Assessment.Admin']
                })
                .when('/assessments/:id', {
                    templateUrl: 'app/assessments/review/assessment-review.html',
                    controller: 'AssessmentReviewController',
                    requiresAuth: true,
                    requiredRoles: ['Assessment.Reader', 'Assessment.Contributor', 'Assessment.Admin'] // Anyone can view
                })
                .when('/assessments/:id/print', {
                    templateUrl: 'app/assessments/print/assessment-print.html',
                    controller: 'AssessmentPrintController',
                    requiresAuth: true,
                    requiredRoles: ['Assessment.Reader', 'Assessment.Contributor', 'Assessment.Admin'] // Anyone can print
                })
                .when('/admin', {
                    templateUrl: 'app/admin/admin.html',
                    controller: 'AdminController',
                    requiresAuth: true,
                    requiredRoles: ['Assessment.Admin'] // Only admins
                })
                .when('/admin/assessment-types', {
                    templateUrl: 'app/admin/assessment-types/assessment-types.html',
                    controller: 'AssessmentTypesController',
                    requiresAuth: true,
                    requiredRoles: ['Assessment.Admin'] // Only admins
                })
                .when('/dashboard', {
                    templateUrl: 'app/dashboard/assessment-dashboard.html',
                    controller: 'AssessmentDashboardController',
                    requiresAuth: true,
                    requiredRoles: ['Assessment.Reader', 'Assessment.Contributor', 'Assessment.Admin'] // Anyone can view dashboard
                })
                .when('/help', {
                    templateUrl: 'app/help/help.html',
                    controller: 'HelpController',
                    requiresAuth: true,
                    requiredRoles: ['Assessment.Reader', 'Assessment.Contributor', 'Assessment.Admin'] // Anyone can view help
                })
                .when('/test/msal-rbac', {
                    template: '<div>Redirecting to MSAL test page...</div>',
                    controller: function($window) {
                        $window.location.href = '/test/msal-rbac';
                    },
                    requiresAuth: false
                })
                .when('/unauthorized', {
                    template: '<div class="container mt-4"><div class="alert alert-warning"><h4>Access Denied</h4><p>You do not have the required permissions to access this page. Please contact your administrator.</p><a href="#/" class="btn btn-primary">Return to Home</a></div></div>'
                })
                .otherwise({
                    redirectTo: '/'
                });

    }]);
    
})();