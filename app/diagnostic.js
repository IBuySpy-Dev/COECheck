/**
 * COECheck Application Diagnostic Tests
 * This script will help diagnose issues with the application.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

// Configuration
const BASE_DIR = path.resolve(__dirname);  // Updated to current directory
const PUBLIC_DIR = path.join(BASE_DIR, 'public');
const CONFIG_DIR = path.join(BASE_DIR, 'config');

console.log('Starting COECheck diagnostics...');
console.log('=================================');

// Test 1: Check if key files exist
function checkRequiredFiles() {
    console.log('\nTest 1: Checking if key files exist...');
    const requiredFiles = [
        { path: path.join(BASE_DIR, 'server.js'), name: 'Server file' },
        { path: path.join(PUBLIC_DIR, 'index.html'), name: 'Main HTML file' },
        { path: path.join(PUBLIC_DIR, 'lib', 'js', 'app.js'), name: 'Main JS bundle' },
        { path: path.join(CONFIG_DIR, 'auth.js'), name: 'Auth configuration' },
        { path: path.join(CONFIG_DIR, 'express.js'), name: 'Express configuration' },
        { path: path.join(CONFIG_DIR, 'routes.js'), name: 'Routes configuration' },
    ];

    let allFilesExist = true;
    
    requiredFiles.forEach(file => {
        try {
            if (fs.existsSync(file.path)) {
                console.log(`✅ ${file.name} exists: ${file.path}`);
            } else {
                console.log(`❌ ${file.name} is missing: ${file.path}`);
                allFilesExist = false;
            }
        } catch (err) {
            console.log(`❌ Error checking ${file.name}: ${err.message}`);
            allFilesExist = false;
        }
    });

    return allFilesExist;
}

// Test 2: Check server.js for entry point issues
function checkServerFile() {
    console.log('\nTest 2: Analyzing server.js...');
    try {
        const serverPath = path.join(BASE_DIR, 'server.js');
        const serverCode = fs.readFileSync(serverPath, 'utf8');
        
        // Check for key components
        const checks = [
            { pattern: /express/i, name: 'Express import' },
            { pattern: /app\s*=\s*express/i, name: 'Express initialization' },
            { pattern: /app\.listen/i, name: 'Server listening' },
            { pattern: /require.*config.*express/i, name: 'Express config' },
            { pattern: /require.*config.*routes/i, name: 'Routes config' },
        ];
        
        let allChecksPass = true;
        checks.forEach(check => {
            if (check.pattern.test(serverCode)) {
                console.log(`✅ ${check.name} found in server.js`);
            } else {
                console.log(`❌ ${check.name} not found in server.js`);
                allChecksPass = false;
            }
        });
        
        return allChecksPass;
    } catch (err) {
        console.log(`❌ Error analyzing server.js: ${err.message}`);
        return false;
    }
}

// Test 3: Check index.html for key components
function checkIndexHtml() {
    console.log('\nTest 3: Analyzing index.html...');
    try {
        const indexPath = path.join(PUBLIC_DIR, 'index.html');
        const indexHtml = fs.readFileSync(indexPath, 'utf8');
        
        // Check for key components
        const checks = [
            { pattern: /<html/i, name: 'HTML tag' },
            { pattern: /<script[^>]*app\.js/i, name: 'Main app.js script' },
            { pattern: /angular/i, name: 'Angular references' },
            { pattern: /ng-view/i, name: 'Angular view directive' },
            { pattern: /msauth/i, name: 'MSAL authentication library' },
        ];
        
        let allChecksPass = true;
        checks.forEach(check => {
            if (check.pattern.test(indexHtml)) {
                console.log(`✅ ${check.name} found in index.html`);
            } else {
                console.log(`❌ ${check.name} not found in index.html`);
                allChecksPass = false;
            }
        });
        
        return allChecksPass;
    } catch (err) {
        console.log(`❌ Error analyzing index.html: ${err.message}`);
        return false;
    }
}

// Test 4: Check app.js bundle for key components
function checkAppJs() {
    console.log('\nTest 4: Analyzing app.js bundle...');
    try {
        const appJsPath = path.join(PUBLIC_DIR, 'lib', 'js', 'app.js');
        const appJs = fs.readFileSync(appJsPath, 'utf8');
        
        // Check for key components
        const checks = [
            { pattern: /angular\.module/i, name: 'Angular module definition' },
            { pattern: /msalAuthService/i, name: 'MSAL Auth Service' },
            { pattern: /msalHttpInterceptor/i, name: 'MSAL HTTP Interceptor' },
            { pattern: /\$routeProvider/i, name: 'Route configuration' },
            { pattern: /requiresAuth/i, name: 'Auth route protection' },
        ];
        
        let allChecksPass = true;
        checks.forEach(check => {
            if (check.pattern.test(appJs)) {
                console.log(`✅ ${check.name} found in app.js`);
            } else {
                console.log(`❌ ${check.name} not found in app.js`);
                allChecksPass = false;
            }
        });
        
        return allChecksPass;
    } catch (err) {
        console.log(`❌ Error analyzing app.js: ${err.message}`);
        return false;
    }
}

// Test 5: Check API endpoint responses
function testApiEndpoints(callback) {
    console.log('\nTest 5: Testing API endpoints...');
    
    let pendingRequests = 0;
    const endpoints = [
        { path: '/api/environment', name: 'Environment API' },
        { path: '/api/groups', name: 'Groups API' },
        { path: '/api/schema', name: 'Schema API' },
    ];
    
    let allEndpointsPass = true;
    
    endpoints.forEach(endpoint => {
        pendingRequests++;
        
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: endpoint.path,
            method: 'GET',
            timeout: 3000
        };
        
        const req = http.request(options, (res) => {
            if (res.statusCode === 200) {
                console.log(`✅ ${endpoint.name} responded with 200 OK`);
            } else {
                console.log(`❌ ${endpoint.name} responded with ${res.statusCode}`);
                allEndpointsPass = false;
            }
            
            pendingRequests--;
            if (pendingRequests === 0) {
                callback(allEndpointsPass);
            }
        });
        
        req.on('error', (e) => {
            console.log(`❌ ${endpoint.name} error: ${e.message}`);
            allEndpointsPass = false;
            
            pendingRequests--;
            if (pendingRequests === 0) {
                callback(allEndpointsPass);
            }
        });
        
        req.on('timeout', () => {
            console.log(`❌ ${endpoint.name} timed out`);
            req.abort();
            allEndpointsPass = false;
        });
        
        req.end();
    });
    
    // If no endpoints were tested, call the callback immediately
    if (pendingRequests === 0) {
        callback(allEndpointsPass);
    }
}

// Test 6: Check for additional MSAL files
function checkMsalFiles() {
    console.log('\nTest 6: Checking for MSAL service files...');
    const msalFiles = [
        { path: path.join(PUBLIC_DIR, 'app', 'msal-service.js'), name: 'MSAL Service' },
        { path: path.join(PUBLIC_DIR, 'app', 'msal-http-interceptor.js'), name: 'MSAL HTTP Interceptor' },
    ];

    let allFilesExist = true;
    
    msalFiles.forEach(file => {
        try {
            if (fs.existsSync(file.path)) {
                console.log(`✅ ${file.name} exists: ${file.path}`);
            } else {
                console.log(`❌ ${file.name} is missing: ${file.path}`);
                allFilesExist = false;
            }
        } catch (err) {
            console.log(`❌ Error checking ${file.name}: ${err.message}`);
            allFilesExist = false;
        }
    });

    return allFilesExist;
}

// Test 7: Check login controller
function checkLoginController() {
    console.log('\nTest 7: Checking login controller...');
    try {
        const loginControllerPath = path.join(PUBLIC_DIR, 'app', 'login', 'login.controller.js');
        
        if (!fs.existsSync(loginControllerPath)) {
            console.log(`❌ Login controller is missing: ${loginControllerPath}`);
            return false;
        }
        
        const loginController = fs.readFileSync(loginControllerPath, 'utf8');
        
        // Check for key components
        const checks = [
            { pattern: /LoginController/i, name: 'LoginController definition' },
            { pattern: /msalAuthService/i, name: 'MSAL Auth Service injection' },
            { pattern: /login\s*=\s*function/i, name: 'Login function' },
        ];
        
        let allChecksPass = true;
        checks.forEach(check => {
            if (check.pattern.test(loginController)) {
                console.log(`✅ ${check.name} found in login controller`);
            } else {
                console.log(`❌ ${check.name} not found in login controller`);
                allChecksPass = false;
            }
        });
        
        return allChecksPass;
    } catch (err) {
        console.log(`❌ Error analyzing login controller: ${err.message}`);
        return false;
    }
}

// Test 8: Check package.json for dependencies
function checkDependencies() {
    console.log('\nTest 8: Checking package.json for dependencies...');
    try {
        const packagePath = path.join(BASE_DIR, 'package.json');
        
        if (!fs.existsSync(packagePath)) {
            console.log(`❌ package.json is missing: ${packagePath}`);
            return false;
        }
        
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        
        // Check for key dependencies
        const requiredDeps = [
            'express',
            'passport',
            'passport-azure-ad',
        ];
        
        let allDepsExist = true;
        requiredDeps.forEach(dep => {
            if (packageJson.dependencies && packageJson.dependencies[dep]) {
                console.log(`✅ ${dep} found in package.json`);
            } else {
                console.log(`❌ ${dep} not found in package.json`);
                allDepsExist = false;
            }
        });
        
        return allDepsExist;
    } catch (err) {
        console.log(`❌ Error analyzing package.json: ${err.message}`);
        return false;
    }
}

// Run all tests
console.log('Running diagnostics...\n');

const test1Result = checkRequiredFiles();
const test2Result = checkServerFile();
const test3Result = checkIndexHtml();
const test4Result = checkAppJs();
const test6Result = checkMsalFiles();
const test7Result = checkLoginController();
const test8Result = checkDependencies();

// Test 5 is asynchronous so we handle it separately
testApiEndpoints((test5Result) => {
    console.log('\n=================================');
    console.log('Diagnostic Results Summary:');
    console.log('=================================');
    console.log(`Test 1 - Required Files: ${test1Result ? '✅ Pass' : '❌ Fail'}`);
    console.log(`Test 2 - Server.js Analysis: ${test2Result ? '✅ Pass' : '❌ Fail'}`);
    console.log(`Test 3 - Index.html Analysis: ${test3Result ? '✅ Pass' : '❌ Fail'}`);
    console.log(`Test 4 - App.js Bundle Analysis: ${test4Result ? '✅ Pass' : '❌ Fail'}`);
    console.log(`Test 5 - API Endpoints: ${test5Result ? '✅ Pass' : '❌ Fail'}`);
    console.log(`Test 6 - MSAL Files: ${test6Result ? '✅ Pass' : '❌ Fail'}`);
    console.log(`Test 7 - Login Controller: ${test7Result ? '✅ Pass' : '❌ Fail'}`);
    console.log(`Test 8 - Dependencies: ${test8Result ? '✅ Pass' : '❌ Fail'}`);
    
    console.log('\n=================================');
    console.log('Recommended Actions:');
    console.log('=================================');
    
    if (!test1Result) {
        console.log('- Create or restore missing key files');
    }
    
    if (!test2Result) {
        console.log('- Fix issues in server.js (missing imports or initialization)');
    }
    
    if (!test3Result) {
        console.log('- Verify index.html is correctly structured and includes all required scripts');
    }
    
    if (!test4Result) {
        console.log('- Check app.js bundle for correct Angular module setup and MSAL integration');
    }
    
    if (!test5Result) {
        console.log('- Ensure the server is running and API endpoints are correctly configured');
    }
    
    if (!test6Result) {
        console.log('- Create MSAL service files or verify their paths');
    }
    
    if (!test7Result) {
        console.log('- Fix login controller to properly use MSAL authentication');
    }
    
    if (!test8Result) {
        console.log('- Install missing dependencies with npm install');
    }
});
