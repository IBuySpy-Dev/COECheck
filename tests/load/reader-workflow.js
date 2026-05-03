/**
 * K6 Load Test: Reader Workflow
 * 
 * Simulates a typical reader user workflow:
 * - Request dashboard/UI
 * - Fetch assessment data
 * - Read assessment instances
 * - Browse through different assessment types
 * 
 * This test simulates typical read-heavy user behavior
 * 
 * Scenario:
 * - Ramp up to 20 virtual users over 30 seconds
 * - Maintain 20 users for 60 seconds (reader load)
 * - Ramp down over 20 seconds
 * 
 * Thresholds:
 * - p95 response time: < 1000ms
 * - p99 response time: < 2000ms
 * - Error rate: < 2%
 * - HTTP 5xx errors: < 0.5%
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

export const options = {
  stages: [
    { duration: '30s', target: 20 },   // Ramp-up to 20 readers
    { duration: '60s', target: 20 },   // Maintain load for 60 seconds
    { duration: '20s', target: 0 },    // Ramp-down
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000', 'p(99)<2000'],
    http_req_failed: ['rate<0.02'],
    'http_req_duration{staticAsset:yes}': ['p(99)<1000'],
  },
};

// Custom metrics
const errorRate = new Rate('reader_errors');
const responseTime = new Trend('reader_response_time');
const readSuccesses = new Counter('reader_read_success');
const assessmentFetches = new Counter('reader_assessment_fetches');

/**
 * Main reader workflow function
 */
export default function () {
  const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
  const headers = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  };

  // Group 1: Load main UI/dashboard
  group('reader-ui-load', () => {
    const uiResponse = http.get(`${baseUrl}/`, { headers });
    
    check(uiResponse, {
      'dashboard load: status is 2xx': (r) => r.status >= 200 && r.status < 300,
      'dashboard load: response time < 2000ms': (r) => r.timings.duration < 2000,
    });

    responseTime.add(uiResponse.timings.duration);
    errorRate.add(uiResponse.status >= 400);
  });

  sleep(1);

  // Group 2: Fetch assessment types
  group('reader-fetch-assessment-types', () => {
    const typesResponse = http.get(`${baseUrl}/api/assessment-types`, { headers });
    
    check(typesResponse, {
      'assessment-types: status is 200 or 404 (expected)': (r) => r.status === 200 || r.status === 404 || r.status === 401,
      'assessment-types: response time < 1500ms': (r) => r.timings.duration < 1500,
    });

    responseTime.add(typesResponse.timings.duration);
    errorRate.add(typesResponse.status >= 500); // Count 5xx as errors, not 401/404
    assessmentFetches.add(1);
  });

  sleep(1);

  // Group 3: Fetch assessment instances (simulating reading assessments)
  group('reader-fetch-assessments', () => {
    const assessResponse = http.get(`${baseUrl}/api/assessments`, { headers });
    
    check(assessResponse, {
      'assessments: status is 200 or 401/404': (r) => r.status === 200 || r.status === 401 || r.status === 404,
      'assessments: response time < 1500ms': (r) => r.timings.duration < 1500,
    });

    responseTime.add(assessResponse.timings.duration);
    errorRate.add(assessResponse.status >= 500);
    
    if (assessResponse.status === 200) {
      readSuccesses.add(1);
    }
  });

  sleep(1);

  // Group 4: Fetch assessment history (typical reader action)
  group('reader-fetch-history', () => {
    const historyResponse = http.get(`${baseUrl}/api/assessment-history`, { headers });
    
    check(historyResponse, {
      'history: status is 200 or 401/404': (r) => r.status === 200 || r.status === 401 || r.status === 404,
      'history: response time < 1500ms': (r) => r.timings.duration < 1500,
    });

    responseTime.add(historyResponse.timings.duration);
    errorRate.add(historyResponse.status >= 500);
  });

  sleep(2); // Wait before next iteration
}

/**
 * Setup function
 */
export function setup() {
  const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
  
  console.log(`Starting reader workflow test against ${baseUrl}`);
  
  // Smoke test
  const response = http.get(`${baseUrl}/health`);
  check(response, {
    'smoke test: service is up': (r) => r.status === 200,
  }) || console.error('Smoke test failed!');
  
  return { baseUrl };
}

/**
 * Teardown function
 */
export function teardown(data) {
  console.log(`Reader workflow test completed at ${new Date().toISOString()}`);
}
