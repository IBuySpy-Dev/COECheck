// MSAL HTTP Interceptor for adding authentication headers to OBO-enabled backend API requests
(function () {
    'use strict';

    angular
        .module('app')
        .factory('msalHttpInterceptor', ['$window', '$q', '$injector', function($window, $q, $injector) {
            
            return {
                request: function(config) {
                    // Only add auth headers to API requests (not templates, external URLs, etc.)
                    if (config.url && config.url.startsWith('/api/')) {
                        // Avoid circular init: never intercept environment probe
                        if (config.url === '/api/environment') {
                            return config;
                        }
                        try {
                            // Get the MSAL service (use $injector to avoid circular dependency)
                            var msalAuthService = $injector.get('msalAuthService');
                            
                            // Check if user is authenticated
                            if (msalAuthService.isAuthenticated()) {
                                // Check if environment config is loaded
                                if (!window.environmentConfig || !window.environmentConfig.aad_client_id) {
                                    console.log('🔐 HTTP Interceptor: Environment config not loaded yet, skipping token for this request');
                                    // Return original config without token - request will proceed without authentication
                                    return config;
                                }
                                
                                // Get access token for OBO API calls
                                return msalAuthService.getAccessToken([
                                    // Request API scope for OBO flow
                                    "api://" + window.environmentConfig.aad_client_id + "/access_as_user"
                                ]).then(function(tokenResponse) {
                                    var accessToken;
                                    
                                    // Handle different response formats
                                    if (typeof tokenResponse === 'string') {
                                        // Development mode or direct token return
                                        accessToken = tokenResponse;
                                    } else if (tokenResponse && tokenResponse.accessToken) {
                                        // Production MSAL returns object with accessToken property
                                        accessToken = tokenResponse.accessToken;
                                    }
                                    
                                    if (accessToken && accessToken !== 'mock-access-token') {
                                        // Add Bearer token to Authorization header for OBO flow
                                        config.headers = config.headers || {};
                                        config.headers.Authorization = 'Bearer ' + accessToken;
                                        console.log('🔐 HTTP Interceptor: Added OBO Bearer token to request', {
                                            url: config.url,
                                            method: config.method,
                                            hasAuth: !!config.headers.Authorization,
                                            tokenPrefix: accessToken.substring(0, 20) + '...'
                                        });
                                    } else {
                                        // Development mode - no token needed since backend uses mock auth
                                        console.log('🔐 HTTP Interceptor: Development mode - no token added to request', {
                                            url: config.url,
                                            method: config.method
                                        });
                                    }
                                    
                                    return config;
                                }).catch(function(error) {
                                    console.error('🔐 HTTP Interceptor: Failed to get access token:', error);
                                    // Continue without token - let the backend handle the auth error
                                    return config;
                                });
                            } else {
                                console.log('🔐 HTTP Interceptor: User not authenticated, allowing request without token');
                                return config;
                            }
                        } catch (error) {
                            console.error('🔐 HTTP Interceptor: Error in request interceptor:', error);
                        }
                    }
                    
                    return config;
                },
                
                response: function(response) {
                    // Log successful API responses for debugging
                    if (response.config && response.config.url && response.config.url.startsWith('/api/')) {
                        console.log('🔐 HTTP Interceptor: API response received', {
                            url: response.config.url,
                            status: response.status,
                            hasData: !!response.data
                        });
                    }
                    return response;
                },
                
                responseError: function(rejection) {
                    // Handle authentication errors
                    if (rejection.status === 401 && rejection.config && rejection.config.url && rejection.config.url.startsWith('/api/')) {
                        console.warn('🔐 HTTP Interceptor: 401 Unauthorized response', {
                            url: rejection.config.url,
                            method: rejection.config.method,
                            hadAuth: !!rejection.config.headers.Authorization
                        });
                        
                        // You could redirect to login here if needed
                        // $window.location.href = '/#/login';
                    }
                    
                    return $q.reject(rejection);
                }
            };
        }])
        .config(['$httpProvider', function($httpProvider) {
            $httpProvider.interceptors.push('msalHttpInterceptor');
        }]);
})();
