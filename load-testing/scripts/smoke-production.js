/**
 * Production Smoke Test — k6
 *
 * Tests publicly accessible endpoints on a production deployment.
 * No authentication required. Validates availability, response times, and content.
 *
 * Run:
 *   k6 run --env K6_BASE_URL=https://app-nextrung-86950.azurewebsites.net load-testing/scripts/smoke-production.js
 */

import http from 'k6/http';
import { sleep, check, group } from 'k6';
import { BASE_URL } from './helpers.js';

const VUS = parseInt(__ENV.K6_VUS || '10', 10);
const DURATION = __ENV.K6_DURATION || '1m';

export const options = {
  scenarios: {
    smoke: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '15s', target: VUS },
        { duration: DURATION, target: VUS },
        { duration: '15s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<1000', 'p(99)<2000'],
    'http_req_failed{endpoint:health}': ['rate<0.01'],
    'http_req_failed{endpoint:spa}': ['rate<0.01'],
    'http_req_failed{endpoint:env}': ['rate<0.01'],
    'http_req_failed{endpoint:faqs}': ['rate<0.01'],
    'http_req_duration{endpoint:health}': ['p(95)<500'],
    'http_req_duration{endpoint:spa}': ['p(95)<1500'],
    'http_req_duration{endpoint:env}': ['p(95)<500'],
    'http_req_duration{endpoint:faqs}': ['p(95)<800'],
  },
};

export default function () {
  group('Health check', () => {
    const res = http.get(`${BASE_URL}/health`, {
      tags: { endpoint: 'health' },
    });
    check(res, {
      'health — status 200': (r) => r.status === 200,
      'health — body has OK': (r) => r.body && r.body.includes('OK'),
      'health — response < 500ms': (r) => r.timings.duration < 500,
    });
  });

  sleep(0.5);

  group('SPA root', () => {
    const res = http.get(`${BASE_URL}/`, {
      tags: { endpoint: 'spa' },
    });
    check(res, {
      'spa — status 200': (r) => r.status === 200,
      'spa — has HTML content': (r) => r.body && r.body.includes('</html>'),
      'spa — has title': (r) => r.body && r.body.includes('NextRung'),
      'spa — response < 1500ms': (r) => r.timings.duration < 1500,
    });
  });

  sleep(0.5);

  group('Environment config', () => {
    const res = http.get(`${BASE_URL}/api/v1/environment`, {
      tags: { endpoint: 'env' },
      headers: { Accept: 'application/json' },
    });
    check(res, {
      'env — status 200': (r) => r.status === 200,
      'env — valid JSON': (r) => {
        try { JSON.parse(r.body); return true; } catch { return false; }
      },
      'env — response < 500ms': (r) => r.timings.duration < 500,
    });
  });

  sleep(0.5);

  group('FAQ docs', () => {
    const res = http.get(`${BASE_URL}/api/v1/documentation/faqs`, {
      tags: { endpoint: 'faqs' },
      headers: { Accept: 'application/json' },
    });
    check(res, {
      'faqs — status 200': (r) => r.status === 200,
      'faqs — response < 800ms': (r) => r.timings.duration < 800,
    });
  });

  group('Auth gate (expected 401)', () => {
    const res = http.get(`${BASE_URL}/api/v1/assessments`, {
      tags: { endpoint: 'auth_gate' },
      headers: { Accept: 'application/json' },
    });
    check(res, {
      'auth gate — returns 401': (r) => r.status === 401,
      'auth gate — response < 500ms': (r) => r.timings.duration < 500,
    });
  });

  sleep(Math.random() * 2 + 1);
}
