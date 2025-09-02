// Manual Authentication Test Instructions
// Run this in the browser console after logging in to verify the authentication fix

console.log('🔐 Testing Authentication Fix...');

// Test 1: Check if MSAL service is loaded
if (typeof angular !== 'undefined' && angular.element(document.body).injector()) {
    const msalService = angular.element(document.body).injector().get('msalAuthService');
    console.log('✅ MSAL Service loaded:', !!msalService);
    console.log('🔐 Is Authenticated:', msalService.isAuthenticated());
    console.log('👤 User Info:', msalService.getUserInfo());
} else {
    console.log('❌ Angular not loaded or initialized');
}

// Test 2: Check if HTTP interceptor is working
fetch('/api/user')
    .then(response => {
        console.log('🌐 API Response Status:', response.status);
        return response.json();
    })
    .then(data => {
        console.log('📊 API Response Data:', data);
        if (data.id) {
            console.log('✅ Authentication working - user data received');
        } else {
            console.log('❌ Authentication issue - no user data');
        }
    })
    .catch(error => {
        console.log('❌ API Error:', error);
    });

// Test 3: Check if navigation is functional
console.log('🧭 Current URL:', window.location.href);
console.log('🔗 Testing navigation...');

// Try to navigate programmatically
if (typeof angular !== 'undefined' && angular.element(document.body).scope()) {
    const scope = angular.element(document.body).scope();
    if (scope.$apply) {
        scope.$apply(() => {
            window.location.hash = '#/admin';
        });
        console.log('🔄 Navigation test initiated to #/admin');
    }
}
