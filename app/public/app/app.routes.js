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
                    requiresAuth: true
                })
                .when('/login', {
                    templateUrl: 'app/login/login.html',
                    controller: 'LoginController'
                })
                .when('/groups', {
                    templateUrl: 'app/groups/groups.html',
                    controller: 'GroupsController',
                    requiresAuth: true
                })
                .when('/groups/:name', {
                    templateUrl: 'app/groups/group/group.html',
                    controller: 'GroupController',
                    requiresAuth: true
                })
                .when('/assessments/new', {
                    templateUrl: 'app/assessments/new/new-assessment.html',
                    controller: 'NewAssessmentController',
                    requiresAuth: true
                })
                .when('/assessments/:id', {
                    templateUrl: 'app/assessments/review/assessment-review.html',
                    controller: 'AssessmentReviewController',
                    requiresAuth: true
                })
                .when('/assessments/:id/print', {
                    templateUrl: 'app/assessments/print/assessment-print.html',
                    controller: 'AssessmentPrintController',
                    requiresAuth: true
                })
                .when('/admin', {
                    templateUrl: 'app/admin/admin.html',
                    controller: 'AdminController',
                    requiresAuth: true
                })
                .when('/help', {
                    templateUrl: 'app/help/help.html',
                    controller: 'HelpController',
                    requiresAuth: true
                })
                .otherwise({
                    redirectTo: '/'
                });

    }]);
    
})();