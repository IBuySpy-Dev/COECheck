var express = require('express');
var router = express.Router();
const { logger, withReq } = require('../utility/logger');
const {
    resolveInstrumentationKey,
    isAppInsightsConfigured,
} = require('../config/appInsights');

// Centralized environment mode detection
function getEnvironmentMode() {
    const nodeEnv = process.env.NODE_ENV || 'development';
    
    // Development modes use mock authentication
    if (nodeEnv === 'development') {
        return 'mock';
    }
    
    // Production modes (production, production_local) use Azure AD
    if (nodeEnv.startsWith('production')) {
        return 'azure_ad';
    }
    
    // Test mode
    if (nodeEnv === 'test') {
        return 'test';
    }
    
    // Default to Azure AD for unknown environments
    return 'azure_ad';
}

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

    // Prefer explicit IK; fall back to parsing connection string (ACA often has CS only).
    // Never expose the connection string itself.
    const instrumentationKey = resolveInstrumentationKey();
    if (instrumentationKey) {
        data.appinsights_instrumentationkey = instrumentationKey;
    }

    const appInsightsConfigured = isAppInsightsConfigured();

    logger.info('Environment API called', withReq(req, {
        nodeEnv: process.env.NODE_ENV,
        hasAADClientId: !!process.env.AAD_CLIENT_ID,
        hasAADTenantId: !!(process.env.AAD_TENANT_ID || process.env.TENANT_ID),
        hasAppInsights: appInsightsConfigured
    }));

    // Enhanced response with additional metadata for frontend
    const enhancedData = {
        ...data,
        timestamp: new Date().toISOString(),
        // Add MSAL configuration hints for frontend
        msal_ready: !!(data.aad_client_id && data.aad_tenant_id),
        auth_method: getEnvironmentMode(), // Clean environment mode detection
        appinsights_configured: appInsightsConfigured
    };

    // Return data 
    res.json(enhancedData);
    
});

module.exports = router;