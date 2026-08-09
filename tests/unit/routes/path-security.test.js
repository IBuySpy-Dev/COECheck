'use strict';

describe('route path security', () => {
    function createResponse() {
        return {
            statusCode: 200,
            body: null,
            status: jest.fn(function (code) {
                this.statusCode = code;
                return this;
            }),
            json: jest.fn(function (body) {
                this.body = body;
                return this;
            })
        };
    }

    afterEach(() => {
        jest.restoreAllMocks();
        jest.resetModules();
    });

    describe('UI routes', () => {
        let router;
        let mockCosmosManager;
        let mockAssessmentConfig;

        beforeEach(() => {
            mockCosmosManager = {
                getDocument: jest.fn(),
                upsertDocument: jest.fn(),
                deleteDocument: jest.fn()
            };
            mockAssessmentConfig = {
                getDynamicUIPaths: jest.fn(() => []),
                getFallbackUIDefinition: jest.fn(pageKey => ({ pageKey }))
            };

            jest.doMock('../../../app/config/cosmos-connection-manager', () =>
                jest.fn(() => mockCosmosManager)
            );
            jest.doMock('../../../app/config/assessment-config', () => mockAssessmentConfig);
            jest.doMock('../../../app/middleware/authenticate', () =>
                jest.fn((req, res, next) => next())
            );
            jest.doMock('../../../app/utility/logger', () => ({
                logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
                withReq: jest.fn((req, data) => data)
            }));

            router = require('../../../app/routes/ui');
        });

        function findHandler(method) {
            const layer = router.stack.find(candidate =>
                candidate.route
                && candidate.route.path === '/:pageKey'
                && candidate.route.methods[method]
            );
            const handlers = layer.route.stack.map(stackItem => stackItem.handle);
            return handlers[handlers.length - 1];
        }

        it.each(['../private', '..\\private', '%2e%2e%2fprivate'])('rejects unsafe GET page key %s before lookup', async (pageKey) => {
            const res = createResponse();

            await findHandler('get')({ params: { pageKey } }, res);

            expect(res.statusCode).toBe(400);
            expect(res.body.error).toBe('Invalid page key');
            expect(mockAssessmentConfig.getDynamicUIPaths).not.toHaveBeenCalled();
            expect(mockCosmosManager.getDocument).not.toHaveBeenCalled();
        });

        it.each(['post', 'put', 'delete'])('rejects unsafe %s page keys before Cosmos access', async (method) => {
            const res = createResponse();

            await findHandler(method)({ params: { pageKey: '../private' }, body: {} }, res);

            expect(res.statusCode).toBe(400);
            expect(res.body.error).toBe('Invalid page key');
            expect(mockCosmosManager.getDocument).not.toHaveBeenCalled();
            expect(mockCosmosManager.upsertDocument).not.toHaveBeenCalled();
            expect(mockCosmosManager.deleteDocument).not.toHaveBeenCalled();
        });

        it('preserves valid dynamic page keys', async () => {
            const previousNodeEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';
            const res = createResponse();

            await findHandler('get')({ params: { pageKey: 'assessment-home' } }, res);

            process.env.NODE_ENV = previousNodeEnv;
            expect(res.statusCode).toBe(200);
            expect(res.body).toEqual({ pageKey: 'assessment-home' });
            expect(mockAssessmentConfig.getDynamicUIPaths).toHaveBeenCalledWith('assessment-home');
        });
    });
});