var express = require('express');
var router = express.Router();

/* GET environment configuration */
// Anonymous route, since the AzureAD ClientID is necessary to establish ADAL
router.get('/', function (req, res) {

    // Set security headers for API responses
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // Define object to hold environmental variables
    var data = {
        aad_client_id: null,
        aad_tenant_id: null,
        appinsights_instrumentationkey: null,
        version: process.env.npm_package_version || '1.0.0',
        api_url: process.env.WEBSITE_URL || '',
        env: process.env.NODE_ENV || 'development'
    };

    // Add AAD if present
    if (process.env.AAD_CLIENT_ID) {
        data.aad_client_id = process.env.AAD_CLIENT_ID;
    }
    
    // Add AAD tenant if present
    if (process.env.AAD_TENANT_ID || process.env.TENANT_ID) {
        data.aad_tenant_id = process.env.AAD_TENANT_ID || process.env.TENANT_ID;
    }

    // Add App Insights if present
    if (process.env.APPINSIGHTS_INSTRUMENTATIONKEY) {
        data.appinsights_instrumentationkey = process.env.APPINSIGHTS_INSTRUMENTATIONKEY;
    }

    // Return data 
    res.json(data);
    
});

module.exports = router;