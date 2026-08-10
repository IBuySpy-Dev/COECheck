/**
 * Tests for logger utility
 * Validates Winston logger setup, requestIdMiddleware, and withReq helper.
 */

describe('logger utility', () => {
    let loggerModule;

    beforeEach(() => {
        jest.resetModules();

        // Mock winston
        jest.mock('winston', () => {
            const mockLogger = {
                info: jest.fn(),
                warn: jest.fn(),
                error: jest.fn(),
                debug: jest.fn(),
            };
            return {
                createLogger: jest.fn(() => mockLogger),
                format: {
                    combine: jest.fn(),
                    timestamp: jest.fn(),
                    errors: jest.fn(),
                    splat: jest.fn(),
                    json: jest.fn(),
                },
                transports: {
                    Console: jest.fn(),
                },
            };
        });

        // Mock applicationinsights as unavailable by default
        jest.mock('applicationinsights', () => { throw new Error('not installed'); });

        loggerModule = require('../../../app/utility/logger');
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.resetModules();
    });

    describe('requestIdMiddleware', () => {
        it('should set correlationId from x-request-id header', () => {
            const req = { headers: { 'x-request-id': 'req-abc-123' } };
            const res = { setHeader: jest.fn() };
            const next = jest.fn();

            loggerModule.requestIdMiddleware(req, res, next);

            expect(req.correlationId).toBe('req-abc-123');
            expect(res.setHeader).toHaveBeenCalledWith('x-request-id', 'req-abc-123');
            expect(next).toHaveBeenCalled();
        });

        it('should set correlationId from x-correlation-id header', () => {
            const req = { headers: { 'x-correlation-id': 'corr-456' } };
            const res = { setHeader: jest.fn() };
            const next = jest.fn();

            loggerModule.requestIdMiddleware(req, res, next);

            expect(req.correlationId).toBe('corr-456');
            expect(res.setHeader).toHaveBeenCalledWith('x-request-id', 'corr-456');
            expect(next).toHaveBeenCalled();
        });

        it('should generate a UUID when no correlation header is present', () => {
            const req = { headers: {} };
            const res = { setHeader: jest.fn() };
            const next = jest.fn();

            loggerModule.requestIdMiddleware(req, res, next);

            expect(req.correlationId).toBeDefined();
            expect(req.correlationId).toMatch(
                /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
            );
            expect(next).toHaveBeenCalled();
        });

        it('should generate UUID when header is empty string', () => {
            const req = { headers: { 'x-request-id': '   ' } };
            const res = { setHeader: jest.fn() };
            const next = jest.fn();

            loggerModule.requestIdMiddleware(req, res, next);

            // Should generate a new UUID, not use the whitespace
            expect(req.correlationId).toMatch(
                /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
            );
            expect(next).toHaveBeenCalled();
        });
    });

    describe('withReq', () => {
        it('should return object with correlationId from request', () => {
            const req = { correlationId: 'test-corr-id' };
            const result = loggerModule.withReq(req, { extra: 'data' });

            expect(result).toEqual({ correlationId: 'test-corr-id', extra: 'data' });
        });

        it('should handle null request', () => {
            const result = loggerModule.withReq(null, { extra: 'data' });
            expect(result).toEqual({ correlationId: null, extra: 'data' });
        });

        it('should default meta to empty object', () => {
            const req = { correlationId: 'abc' };
            const result = loggerModule.withReq(req);
            expect(result).toEqual({ correlationId: 'abc' });
        });
    });

    describe('enhancedLogger', () => {
        it('should export a logger object with info/warn/error methods', () => {
            expect(typeof loggerModule.logger.info).toBe('function');
            expect(typeof loggerModule.logger.warn).toBe('function');
            expect(typeof loggerModule.logger.error).toBe('function');
        });

        it('should call underlying winston logger on info()', () => {
            const winston = require('winston');
            const underlyingLogger = winston.createLogger();

            loggerModule.logger.info('test message', { key: 'value' });

            expect(underlyingLogger.info).toHaveBeenCalledWith('test message', { key: 'value' });
        });

        it('should call underlying winston logger on warn()', () => {
            const winston = require('winston');
            const underlyingLogger = winston.createLogger();

            loggerModule.logger.warn('warning message', { key: 'val' });

            expect(underlyingLogger.warn).toHaveBeenCalledWith('warning message', { key: 'val' });
        });

        it('should call underlying winston logger on error()', () => {
            const winston = require('winston');
            const underlyingLogger = winston.createLogger();

            loggerModule.logger.error('error message', { key: 'val' });

            expect(underlyingLogger.error).toHaveBeenCalledWith('error message', { key: 'val' });
        });
    });

    describe('enhancedLogger with Application Insights', () => {
        it('should track trace on info when AI is available', () => {
            jest.resetModules();

            const mockTrackTrace = jest.fn();
            const mockTrackException = jest.fn();
            jest.mock('applicationinsights', () => ({
                defaultClient: {
                    trackTrace: mockTrackTrace,
                    trackException: mockTrackException,
                }
            }));
            jest.mock('winston', () => {
                const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
                return {
                    createLogger: jest.fn(() => mockLogger),
                    format: { combine: jest.fn(), timestamp: jest.fn(), errors: jest.fn(), splat: jest.fn(), json: jest.fn() },
                    transports: { Console: jest.fn() },
                };
            });

            const mod = require('../../../app/utility/logger');
            mod.logger.info('test info', { foo: 'bar' });

            expect(mockTrackTrace).toHaveBeenCalledWith({
                message: 'test info',
                severityLevel: 1,
                properties: { foo: 'bar' }
            });
        });

        it('should track exception on error with error object', () => {
            jest.resetModules();

            const mockTrackTrace = jest.fn();
            const mockTrackException = jest.fn();
            jest.mock('applicationinsights', () => ({
                defaultClient: {
                    trackTrace: mockTrackTrace,
                    trackException: mockTrackException,
                }
            }));
            jest.mock('winston', () => {
                const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
                return {
                    createLogger: jest.fn(() => mockLogger),
                    format: { combine: jest.fn(), timestamp: jest.fn(), errors: jest.fn(), splat: jest.fn(), json: jest.fn() },
                    transports: { Console: jest.fn() },
                };
            });

            const mod = require('../../../app/utility/logger');
            const testError = new Error('boom');
            mod.logger.error('something broke', { error: testError });

            expect(mockTrackException).toHaveBeenCalledWith({
                exception: testError,
                properties: { error: testError }
            });
        });

        it('should track trace on error without error object', () => {
            jest.resetModules();

            const mockTrackTrace = jest.fn();
            const mockTrackException = jest.fn();
            jest.mock('applicationinsights', () => ({
                defaultClient: {
                    trackTrace: mockTrackTrace,
                    trackException: mockTrackException,
                }
            }));
            jest.mock('winston', () => {
                const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
                return {
                    createLogger: jest.fn(() => mockLogger),
                    format: { combine: jest.fn(), timestamp: jest.fn(), errors: jest.fn(), splat: jest.fn(), json: jest.fn() },
                    transports: { Console: jest.fn() },
                };
            });

            const mod = require('../../../app/utility/logger');
            mod.logger.error('plain error', { context: 'startup' });

            expect(mockTrackTrace).toHaveBeenCalledWith({
                message: 'plain error',
                severityLevel: 3,
                properties: { context: 'startup' }
            });
            expect(mockTrackException).not.toHaveBeenCalled();
        });
    });

    describe('getAiClient', () => {
        it('returns null when applicationinsights is unavailable', () => {
            expect(loggerModule.getAiClient()).toBeNull();
        });

        it('lazily returns defaultClient when available after module load', () => {
            jest.resetModules();
            const mockClient = { trackTrace: jest.fn() };
            jest.mock('winston', () => {
                const mockLogger = {
                    info: jest.fn(),
                    warn: jest.fn(),
                    error: jest.fn(),
                    debug: jest.fn(),
                };
                return {
                    createLogger: jest.fn(() => mockLogger),
                    format: {
                        combine: jest.fn(),
                        timestamp: jest.fn(),
                        errors: jest.fn(),
                        splat: jest.fn(),
                        json: jest.fn(),
                    },
                    transports: { Console: jest.fn() },
                };
            });
            jest.mock('applicationinsights', () => ({ defaultClient: mockClient }));
            const mod = require('../../../app/utility/logger');
            expect(mod.getAiClient()).toBe(mockClient);
            mod.logger.info('hello', { a: 1 });
            expect(mockClient.trackTrace).toHaveBeenCalled();
        });
    });
});
