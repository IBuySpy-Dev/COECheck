// Simple stub for MSAL service to prevent dependency errors
(function () {
    'use strict';

    angular
        .module('app')
        .factory('msalAuthService', function() {
            return {
                login: function() { 
                    console.log('Mock login - development mode'); 
                },
                logout: function() { 
                    console.log('Mock logout - development mode'); 
                },
                isAuthenticated: function() { 
                    return true; 
                },
                getUserInfo: function() { 
                    return { 
                        name: 'Development User',
                        username: 'dev.user@example.com',
                        upn: 'dev.user@example.com'
                    }; 
                }
            };
        });
})();
