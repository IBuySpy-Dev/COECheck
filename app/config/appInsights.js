module.exports = function () {
    const hasConnStr = !!process.env.APPLICATIONINSIGHTS_CONNECTION_STRING;
    const hasIk = !!process.env.APPINSIGHTS_INSTRUMENTATIONKEY;

    // If an AppInsights env variable is present then configure the app to use AppInsights
    if (hasConnStr || hasIk) {
        console.info('Application Insights configuration detected');
        const appInsights = require('applicationinsights');

        // Prefer connection string if provided; setup() will also read env vars automatically
        const setupArg = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING || undefined;

        try {
            appInsights
                .setup(setupArg)
                .setDistributedTracingMode(appInsights.DistributedTracingModes.AI)
                .setAutoCollectRequests(true)
                .setAutoCollectDependencies(true)
                .setAutoCollectExceptions(true)
                .setAutoCollectPerformance(true, true)
                .setAutoCollectConsole(true, true) // capture console logs
                .setSendLiveMetrics(false)
                .setUseDiskRetryCaching(true)
                .start();

            // Set a stable cloud role name for easier filtering in Logs
            const client = appInsights.defaultClient;
            if (client && client.context && client.context.keys) {
                client.context.tags[client.context.keys.cloudRole] = process.env.APPINSIGHTS_CLOUD_ROLE_NAME || 'NextRung-Web';
            }
        } catch (e) {
            console.error('Failed to initialize Application Insights:', e && e.message ? e.message : e);
        }
    } else {
        console.log('No Application Insights configuration detected');
    }
};