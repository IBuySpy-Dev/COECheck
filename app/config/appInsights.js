'use strict';

/**
 * Resolve cloud role name for App Insights filtering across hosts.
 * Prefer explicit env, then platform-injected names (ACA / App Service).
 */
function resolveCloudRoleName() {
    return (
        process.env.APPINSIGHTS_CLOUD_ROLE_NAME ||
        process.env.CONTAINER_APP_NAME ||
        process.env.WEBSITE_SITE_NAME ||
        'NextRung-Web'
    );
}

/**
 * Extract InstrumentationKey from APPLICATIONINSIGHTS_CONNECTION_STRING when
 * APPINSIGHTS_INSTRUMENTATIONKEY is not set (common on ACA).
 * Does not log or return the full connection string.
 */
function instrumentationKeyFromConnectionString(connectionString) {
    if (!connectionString || typeof connectionString !== 'string') {
        return null;
    }
    const match = /(?:^|;)InstrumentationKey=([^;]+)/i.exec(connectionString.trim());
    const key = match && match[1] ? match[1].trim() : '';
    return key || null;
}

function resolveInstrumentationKey() {
    if (process.env.APPINSIGHTS_INSTRUMENTATIONKEY) {
        return process.env.APPINSIGHTS_INSTRUMENTATIONKEY;
    }
    return instrumentationKeyFromConnectionString(
        process.env.APPLICATIONINSIGHTS_CONNECTION_STRING
    );
}

function isAppInsightsConfigured() {
    return !!(
        process.env.APPLICATIONINSIGHTS_CONNECTION_STRING ||
        process.env.APPINSIGHTS_INSTRUMENTATIONKEY
    );
}

/**
 * Initialize Application Insights early in process startup (before Express routes).
 * Safe no-op when neither connection string nor instrumentation key is present.
 */
function setupAppInsights() {
    if (!isAppInsightsConfigured()) {
        console.log('No Application Insights configuration detected');
        return { configured: false, cloudRole: null };
    }

    console.info('Application Insights configuration detected');
    const appInsights = require('applicationinsights');
    const setupArg = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING || undefined;
    const cloudRole = resolveCloudRoleName();

    try {
        appInsights
            .setup(setupArg)
            .setDistributedTracingMode(appInsights.DistributedTracingModes.AI)
            .setAutoCollectRequests(true)
            .setAutoCollectDependencies(true)
            .setAutoCollectExceptions(true)
            .setAutoCollectPerformance(true, true)
            .setAutoCollectConsole(true, true)
            .setSendLiveMetrics(false)
            .setUseDiskRetryCaching(true)
            .start();

        const client = appInsights.defaultClient;
        if (client && client.context && client.context.keys) {
            client.context.tags[client.context.keys.cloudRole] = cloudRole;
        }

        console.info(`Application Insights started (cloudRole=${cloudRole})`);
        return { configured: true, cloudRole };
    } catch (e) {
        console.error(
            'Failed to initialize Application Insights:',
            e && e.message ? e.message : e
        );
        return { configured: false, cloudRole, error: true };
    }
}

module.exports = setupAppInsights;
module.exports.resolveCloudRoleName = resolveCloudRoleName;
module.exports.instrumentationKeyFromConnectionString = instrumentationKeyFromConnectionString;
module.exports.resolveInstrumentationKey = resolveInstrumentationKey;
module.exports.isAppInsightsConfigured = isAppInsightsConfigured;
