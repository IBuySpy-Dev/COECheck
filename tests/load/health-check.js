/**
 * K6 Load Test: Health Check Endpoint
 * 
 * Tests the /health endpoint under various load conditions
 * This is the simplest baseline test to verify service availability
 * 
 * Scenario:
 * - Ramp up to 10 virtual users over 10 seconds
 * - Maintain 10 users for 30 seconds
 * - Ramp down over 10 seconds
 * 
 * Thresholds:
 * - p95 response time: < 500ms
 * - p99 response time: < 1000ms
 * - Error rate: < 1%
 * - Success rate: > 99%
 */

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 10 },   // Ramp-up to 10 virtual users
    { duration: '30s', target: 10 },   // Stay at 10 virtual users
    { duration: '10s', target: 0 },    // Ramp-down to 0 virtual users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'],
  },
};

/**
 * Main test function
 * Each virtual user executes this function repeatedly
 */
export default function () {
  const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
  
  const response = http.get(`${baseUrl}/health`);
  
  const checks = check(response, {
    'status is 200': (r) => r.status === 200,
    'body contains status': (r) => r.body.includes('status'),
    'response time < 500ms': (r) => r.timings.duration < 500,
    'response time < 1000ms': (r) => r.timings.duration < 1000,
    'body has timestamp': (r) => r.body.includes('timestamp'),
    'body has uptime': (r) => r.body.includes('uptime'),
  });

  if (!checks) {
    console.error(`Health check failed at ${new Date().toISOString()}`);
  }

  // Wait 1 second between requests per VU
  sleep(1);
}

/**
 * Setup function - runs once before the test
 * Useful for initialization or smoke testing
 */
export function setup() {
  const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
  
  console.log(`Starting health check test against ${baseUrl}`);
  
  // Perform a smoke test
  const response = http.get(`${baseUrl}/health`);
  
  check(response, {
    'smoke test: health endpoint returns 200': (r) => r.status === 200,
  }) || console.error('Smoke test failed! Service may be down.');
  
  return { baseUrl };
}

/**
 * Teardown function - runs once after the test
 * Useful for cleanup or final checks
 */
export function teardown(data) {
  console.log(`Health check test completed at ${new Date().toISOString()}`);
  console.log(`Base URL used: ${data.baseUrl}`);
}
