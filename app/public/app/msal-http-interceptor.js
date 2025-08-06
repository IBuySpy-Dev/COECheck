// Simple stub for MSAL HTTP interceptor to prevent dependency errors
(function () {
    'use strict';

    angular
        .module('app')
        .factory('msalHttpInterceptor', function() {
            return {
                request: function(config) {
                    return config;
                },
                response: function(response) {
                    return response;
                }
            };
        });
})();
