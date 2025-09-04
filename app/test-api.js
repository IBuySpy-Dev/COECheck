// Simple test script to verify API responses
const http = require('http');

function testAPI(path, description) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3001,
            path: path,
            method: 'GET'
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                console.log(`\n=== ${description} ===`);
                console.log(`Status: ${res.statusCode}`);
                console.log(`Response:`, data);
                resolve(data);
            });
        });

        req.on('error', (e) => {
            console.error(`Error testing ${description}:`, e);
            reject(e);
        });

        req.end();
    });
}

async function runTests() {
    try {
        await testAPI('/api/environment', 'Environment API');
        await testAPI('/api/dev/users', 'Mock Users API');
    } catch (error) {
        console.error('Test failed:', error);
    }
}

runTests();
