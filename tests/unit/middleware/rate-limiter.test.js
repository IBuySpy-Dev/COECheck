const express = require('express');
const request = require('supertest');

describe('API rate limiting', () => {
  let apiLimiter;
  let authLimiter;

  beforeEach(() => {
    jest.resetModules();
    process.env.NODE_ENV = 'test';
    ({ apiLimiter, authLimiter } = require('../../../app/middleware/rate-limiter'));
  });

  afterEach(() => {
    delete process.env.NODE_ENV;
  });

  function createApp(limiter) {
    const app = express();
    app.use(limiter);
    app.get('/api/v1/version', (_req, res) => res.json({ ok: true }));
    return app;
  }

  test('returns standard rate-limit headers and rejects requests over the API limit', async () => {
    const app = createApp(apiLimiter);

    for (let requestNumber = 1; requestNumber <= 100; requestNumber += 1) {
      const response = await request(app).get('/api/v1/version');
      expect(response.status).toBe(200);
    }

    const limitedResponse = await request(app).get('/api/v1/version');

    expect(limitedResponse.status).toBe(429);
    expect(limitedResponse.headers).toHaveProperty('ratelimit-limit', '100');
    expect(limitedResponse.headers).toHaveProperty('ratelimit-remaining', '0');
    expect(limitedResponse.headers).toHaveProperty('ratelimit-reset');
    expect(limitedResponse.headers).not.toHaveProperty('x-ratelimit-limit');
    expect(limitedResponse.body).toEqual({
      error: 'Too many requests, please try again later.',
    });
  });

  test('uses a stricter limit for authentication-sensitive requests', async () => {
    const app = createApp(authLimiter);

    for (let requestNumber = 1; requestNumber <= 20; requestNumber += 1) {
      const response = await request(app).get('/api/v1/version');
      expect(response.status).toBe(200);
    }

    const limitedResponse = await request(app).get('/api/v1/version');

    expect(limitedResponse.status).toBe(429);
    expect(limitedResponse.headers).toHaveProperty('ratelimit-limit', '20');
    expect(limitedResponse.body).toEqual({
      error: 'Too many authentication attempts, please try again later.',
    });
  });
});