(function () {
    'use strict';

    angular
        .module('app')
        .config(['$httpProvider', function ($httpProvider) {
            // Add the MSAL HTTP interceptor
            $httpProvider.interceptors.push('msalHttpInterceptor');
        }])
        .run(['$rootScope', '$location', 'msalAuthService', 'rbacService', function ($rootScope, $location, msalAuthService, rbacService) {
            // Initialize userInfo on rootScope with defaults immediately
            $rootScope.userInfo = {
                userName: 'dev.user@example.com',
                profile: {
                    name: 'Development User',
                    upn: 'dev.user@example.com'
                }
            };

            // Initialize and update user info when auth completes
            msalAuthService.initialize().then(function() {
                console.log('🔐 App Auth: MSAL service initialization completed');
                
                // Update userInfo with actual authenticated user
                var actualUserInfo = msalAuthService.getUserInfo();
                if (actualUserInfo) {
                    console.log('🔐 App Auth: Updating rootScope with real user info:', actualUserInfo);
                    $rootScope.userInfo = {
                        userName: actualUserInfo.username || actualUserInfo.upn,
                        profile: {
                            name: actualUserInfo.name || 'User',
                            upn: actualUserInfo.upn || actualUserInfo.username
                        }
                    };
                    
                    // Removed $rootScope.$apply() to avoid digest cycle errors
                    // AngularJS will handle digest cycle automatically
                }
            }).catch(function(error) {
                console.error('🔐 App Auth: MSAL initialization failed:', error);
            });

            console.log('MSAL service initialization started');

            // Listen for route changes to check authentication and authorization
            $rootScope.$on('$routeChangeStart', function (event, next) {
                if (next.requiresAuth) {
                    if (!msalAuthService.isAuthenticated()) {
                        event.preventDefault();
                        $rootScope.savedRoute = next.originalPath;
                        $location.path('/login');
                        return;
                    }

                    // If route has role requirements, check authorization
                    if (next.requiredRoles && next.requiredRoles.length > 0) {
                        // Initialize RBAC if not already done
                        if (!rbacService.isInitialized()) {
                            rbacService.initialize().then(function() {
                                checkRoleAccess(event, next);
                            }).catch(function(error) {
                                console.error('🔐 Auth Guard: RBAC initialization failed:', error);
                                // Allow access with default reader role on error
                                if (!rbacService.hasAnyRole(next.requiredRoles)) {
                                    event.preventDefault();
                                    $location.path('/unauthorized');
                                }
                            });
                        } else {
                            checkRoleAccess(event, next);
                        }
                    }
                }
            });

            function checkRoleAccess(event, next) {
                if (!rbacService.hasAnyRole(next.requiredRoles)) {
                    console.log('🔐 Auth Guard: User lacks required roles for route:', next.requiredRoles);
                    event.preventDefault();
                    $location.path('/unauthorized');
                }
            }

            // Handle unauthorized requests
            $rootScope.$on('msal:unauthorized', function () {
                console.log('Unauthorized access detected');
            });

            // Handle successful login
            $rootScope.$on('msal:loginSuccess', function (event, user) {
                console.log('Login successful', user);
                if ($rootScope.savedRoute) {
                    $location.path($rootScope.savedRoute);
                    delete $rootScope.savedRoute;
                }
            });
        }]);
})();