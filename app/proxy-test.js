// Test script to check Azure AD metadata endpoint configuration
require('dotenv').config(); // Load environment variables
const https = require('https');

// Get the same environment variables that the app uses
const tenantId = process.env.AAD_TENANT_ID;
const clientId = process.env.AAD_CLIENT_ID;

console.log('🔧 Environment Configuration Check:');
console.log('   NODE_ENV:', process.env.NODE_ENV);
console.log('   AAD_TENANT_ID:', tenantId);
console.log('   AAD_CLIENT_ID:', clientId);
console.log('   AAD_CLIENT_SECRET:', process.env.AAD_CLIENT_SECRET ? 'Present' : 'Missing');

// Construct the metadata URL exactly like the authenticate.js does
const metadataUrl = `https://login.microsoftonline.com/${tenantId}/v2.0/.well-known/openid_configuration`;
const expectedIssuer = `https://login.microsoftonline.com/${tenantId}/v2.0`;

console.log('\n🎯 Azure AD Configuration Check:');
console.log('   Metadata URL:', metadataUrl);
console.log('   Expected Issuer:', expectedIssuer);
console.log('   Client ID (Audience):', clientId);

console.log('🔍 Testing Azure AD metadata endpoint connectivity...');
console.log('📍 Endpoint:', metadataUrl);

https.get(metadataUrl, (res) => {
    console.log('✅ Connection successful!');
    console.log('📊 Status Code:', res.statusCode);
    console.log('📋 Headers:', Object.keys(res.headers));
    
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        try {
            const metadata = JSON.parse(data);
            console.log('🎯 Metadata keys:', Object.keys(metadata));
            console.log('🔑 Issuer:', metadata.issuer);
            console.log('✅ Azure AD metadata is accessible!');
        } catch (e) {
            console.log('❌ Invalid JSON response');
        }
    });
}).on('error', (err) => {
    console.error('❌ Connection failed:', err.message);
    console.error('🚨 This is why authentication is failing!');
    
    if (err.code === 'ENOTFOUND') {
        console.log('💡 DNS resolution failed - check your network connection');
    } else if (err.code === 'ECONNREFUSED') {
        console.log('💡 Connection refused - likely firewall blocking');
    } else if (err.code === 'ETIMEDOUT') {
        console.log('💡 Connection timeout - likely proxy/firewall issue');
    }
    
    console.log('\n🔧 Possible solutions:');
    console.log('1. Configure corporate firewall to allow *.microsoftonline.com');
    console.log('2. Set proxy environment variables: HTTPS_PROXY, HTTP_PROXY');
    console.log('3. Contact your IT team to whitelist Azure AD endpoints');
});
