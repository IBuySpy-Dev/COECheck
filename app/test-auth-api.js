#!/usr/bin/env node

const token = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsImtpZCI6IkpZaEFjVFBNWl9MWDZEQmxPV1E3SG4wTmVYRSJ9.eyJhdWQiOiI1ZTY5M2FhOC0zZTkzLTQ0OGQtYmU1ZS1lYTQyYzNmNzZjZTYiLCJpc3MiOiJodHRwczovL2xvZ2luLm1pY3Jvc29mdG9ubGluZS5jb20vNjI4Mzc3NTEtNGU0OC00ZDA2LThiY2ItNTdiZTFhNjY5Yjc4L3YyLjAiLCJpYXQiOjE3NTcyMTAzMzYsIm5iZiI6MTc1NzIxMDMzNiwiZXhwIjoxNzU3MjE0MjM2LCJhaW8iOiJBYVFBVy84WkFBQUFKeTg0b1ZkaXJidTVYS2JJandWVGxGWGZIUmFGY3F3b1NGK051Z0taU1lKUTZXanVFNUdLNy82UDBYQitFV3gvSEtORjNBc3RqaHAxY24wM2hJb0xjWmpFck1WNzR0VkpwZ01tQXVvcVNBL0ZvbnNsUzc4Wnl5S3ovb1VCK2pvd1pMMEJmZjg1RzZRZVZTay81RE8rSTY5OFVzVGtuSE4vcDA0UjZ0dExwaWhySC92OU5MRkN5anpFeXVNWHMxQ2tSRkpGUFJFNFRBaExaZ3Rhb1lGSTB3PT0iLCJuYW1lIjoiSXNyYWVsIFZlZ2EgKEFkbWluKSIsIm5vbmNlIjoiNmU3YTkzZTgtNTJhZS00ZDU1LWI4ZWUtMGRjYTA2NTM3ZTBhIiwib2lkIjoiZGJiOTg4NDItMDAyNC00NDc0LWE2OWEtYTI3YWNkNzM1YmVmIiwicHJlZmVycmVkX3VzZXJuYW1lIjoiYS1pdmVnYUBpYnV5c3B5Lm5ldCIsInJoIjoiMS5BYmNBVVhlRFlraE9CazJMeTFlLUdtYWJlS2c2YVY2VFBvMUV2bDdxUXNQM2JPYlNBWC0zQUEuIiwicm9sZXMiOlsiQXNzZXNzbWVudC5BZG1pbiIsIkFzc2Vzc21lbnQuQ29udHJpYnV0b3IiXSwic2lkIjoiMDA1ZWEyYTktOThlNy05NjQ5LTcyM2QtNmQ5Mjk4MmRhODYxIiwic3ViIjoieldjMWszcmhSbnhaSmNlSFRwWlB2NFZOVGpiN3lkZmFpZ09OMDZuUWZVVSIsInRpZCI6IjYyODM3NzUxLTRlNDgtNGQwNi04YmNiLTU3YmUxYTY2OWI3OCIsInV0aSI6ImtYYnkxWk0tWkVDRnlhVUl4VmhlQUEiLCJ2ZXIiOiIyLjAifQ.dKEWaU90XQ5nVAY_YOrXAiqt2Gfd8rTGi0phjS3EdkZV0jDkTjA7sBnWFprNAADgmqQRDqp15KPSsf819LJmAajNs3QlcgLT6hazGaklyCfhQV-8NsJFw53T13gWpdHJ2a3EEslGC93HLNjfruUQzN9IiFOo27m74VTnT9flX13pd89VhTZdTuQbjZ-iJnaLy1Jzsi23PTLIVD_IKC1z_m2u9HDGXPytYiOHO31vrBEs32l6UfgVTz446gDO6zoThNlIYPAGOpYOmrJRUJ5glmOG6JucZYHuyueJAQ_K1hLZc865oWOL2lNDQT19aUkoN_87XC6281Dgw_mzgoL1Bg";

const http = require('http');

async function testEndpoint(endpoint, name) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3004,
            path: endpoint,
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        };

        console.log(`\n🧪 Testing ${name} (${endpoint}):`);
        
        const req = http.request(options, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                console.log(`   Status: ${res.statusCode} ${res.statusMessage}`);
                console.log(`   Response: ${data}`);
                
                if (data) {
                    try {
                        const parsed = JSON.parse(data);
                        console.log(`   Parsed:`, JSON.stringify(parsed, null, 2));
                    } catch (e) {
                        console.log(`   Raw response (not JSON):`, data);
                    }
                }
                resolve({ status: res.statusCode, data });
            });
        });

        req.on('error', (err) => {
            console.log(`   Error: ${err.message}`);
            reject(err);
        });

        req.end();
    });
}

async function main() {
    console.log('🔐 Testing COECheck API with Azure AD Token');
    console.log('================================================');
    
    // Decode token first
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    console.log(`👤 User: ${payload.name}`);
    console.log(`📧 UPN: ${payload.preferred_username}`);
    console.log(`🏷️  Roles: ${payload.roles.join(', ')}`);
    console.log(`⏰ Expires: ${new Date(payload.exp * 1000).toISOString()}`);
    
    // Test endpoints
    try {
        await testEndpoint('/health', 'Health Check (no auth)');
        await testEndpoint('/api/environment', 'Environment (no auth)');
        await testEndpoint('/api/user', 'User Info');
        await testEndpoint('/api/test/rbac', 'RBAC Test');
        await testEndpoint('/api/assessments', 'Assessments');
    } catch (error) {
        console.error('Test failed:', error);
    }
}

main();
