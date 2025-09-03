(function () {
    'use strict';

    angular
        .module('app')
        .config(['$httpProvider', function ($httpProvider) {
            // Add the MSAL HTTP interceptor
            $httpProvider.interceptors.push('msalHttpInterceptor');
        }])
        .run(['$rootScope', '$location', 'msalAuthService', function ($rootScope, $location, msalAuthService) {
            // Initialize userInfo on rootScope first
            $rootScope.userInfo = {
                userName: '',
                profile: {
                    name: '',
                    upn: ''
                }
            };

            // Initialize MSAL service
            msalAuthService.initialize().then(function() {
                console.log('MSAL service initialized successfully');
                setupUserInfo();
            }).catch(function(error) {
                console.error('Failed to initialize MSAL service:', error);
                // Setup user info anyway for fallback
                setupUserInfo();
            });
            
            // Initialize userInfo on rootScope so all controllers can access it
            function setupUserInfo() {
                // Don't call other MSAL methods here - they will trigger ensureInitialized() again
                // Just set default user info and let individual pages handle authentication checks
                try {
                    if (msalAuthService.isAuthenticated()) {
                        var account = msalAuthService.getUserInfo();
                        if (account) {
                            $rootScope.userInfo = {
                                userName: account.username || account.upn || 'dev.user@example.com',
                                profile: {
                                    name: account.name || account.username || 'Development User',
                                    upn: account.upn || account.username || 'dev.user@example.com'
                                }
                            };
                        }
                    }
                } catch (error) {
                    console.warn('Error setting up user info:', error);
                    // Keep default empty user info
                }
            }

            // Setup userInfo immediately
            setupUserInfo();

            // Setup userInfo immediately
            setupUserInfo();

            // Listen for route changes to check authentication
            $rootScope.$on('$routeChangeStart', function (event, next) {
                if (next.requiresAuth && !msalAuthService.isAuthenticated()) {
                    // If the route requires auth and user is not authenticated, redirect to login
                    event.preventDefault();
                    $rootScope.savedRoute = next.originalPath;
                    $location.path('/login');
                }
            });

            // Handle unauthorized requests
            $rootScope.$on('msal:unauthorized', function () {
                console.log('Unauthorized access detected');
            });

            // Handle successful login
            $rootScope.$on('msal:loginSuccess', function (event, user) {
                console.log('Login successful', user);
                // Update userInfo with the new user data
                setupUserInfo();
                // Redirect to the intended route if any
                if ($rootScope.savedRoute) {
                    $location.path($rootScope.savedRoute);
                    delete $rootScope.savedRoute;
                }
            });
        }]);
})();