/**
 * Application Insights bootstrap helpers
 */
describe('appInsights config', () => {
    const ORIGINAL_ENV = process.env;

    beforeEach(() => {
        jest.resetModules();
        process.env = { ...ORIGINAL_ENV };
        delete process.env.APPLICATIONINSIGHTS_CONNECTION_STRING;
        delete process.env.APPINSIGHTS_INSTRUMENTATIONKEY;
        delete process.env.APPINSIGHTS_CLOUD_ROLE_NAME;
        delete process.env.CONTAINER_APP_NAME;
        delete process.env.WEBSITE_SITE_NAME;
    });

    afterAll(() => {
        process.env = ORIGINAL_ENV;
    });

    function load() {
        return require('../../../app/config/appInsights');
    }

    describe('resolveCloudRoleName', () => {
        it('uses APPINSIGHTS_CLOUD_ROLE_NAME first', () => {
            process.env.APPINSIGHTS_CLOUD_ROLE_NAME = 'role-explicit';
            process.env.CONTAINER_APP_NAME = 'aca-ignored';
            process.env.WEBSITE_SITE_NAME = 'app-ignored';
            expect(load().resolveCloudRoleName()).toBe('role-explicit');
        });

        it('falls back to CONTAINER_APP_NAME then WEBSITE_SITE_NAME then default', () => {
            process.env.CONTAINER_APP_NAME = 'aca-nextrung-dev';
            expect(load().resolveCloudRoleName()).toBe('aca-nextrung-dev');

            delete process.env.CONTAINER_APP_NAME;
            process.env.WEBSITE_SITE_NAME = 'app-nextrung-dev';
            jest.resetModules();
            expect(load().resolveCloudRoleName()).toBe('app-nextrung-dev');

            delete process.env.WEBSITE_SITE_NAME;
            jest.resetModules();
            expect(load().resolveCloudRoleName()).toBe('NextRung-Web');
        });
    });

    describe('instrumentationKeyFromConnectionString', () => {
        it('parses InstrumentationKey from connection string', () => {
            const key = load().instrumentationKeyFromConnectionString(
                'InstrumentationKey=abc-123;IngestionEndpoint=https://example.in.applicationinsights.azure.com/'
            );
            expect(key).toBe('abc-123');
        });

        it('returns null for missing or invalid input', () => {
            const mod = load();
            expect(mod.instrumentationKeyFromConnectionString(null)).toBeNull();
            expect(mod.instrumentationKeyFromConnectionString('')).toBeNull();
            expect(mod.instrumentationKeyFromConnectionString('IngestionEndpoint=https://x/')).toBeNull();
        });
    });

    describe('resolveInstrumentationKey', () => {
        it('prefers APPINSIGHTS_INSTRUMENTATIONKEY over connection string', () => {
            process.env.APPINSIGHTS_INSTRUMENTATIONKEY = 'ikey-direct';
            process.env.APPLICATIONINSIGHTS_CONNECTION_STRING =
                'InstrumentationKey=ikey-from-cs;IngestionEndpoint=https://example/';
            expect(load().resolveInstrumentationKey()).toBe('ikey-direct');
        });

        it('parses key from connection string when IK env missing', () => {
            process.env.APPLICATIONINSIGHTS_CONNECTION_STRING =
                'InstrumentationKey=ikey-from-cs;IngestionEndpoint=https://example/';
            expect(load().resolveInstrumentationKey()).toBe('ikey-from-cs');
        });
    });

    describe('isAppInsightsConfigured', () => {
        it('is true when CS or IK present', () => {
            expect(load().isAppInsightsConfigured()).toBe(false);
            process.env.APPLICATIONINSIGHTS_CONNECTION_STRING = 'InstrumentationKey=x;';
            jest.resetModules();
            expect(load().isAppInsightsConfigured()).toBe(true);
        });
    });
});
