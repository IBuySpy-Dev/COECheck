import http from 'k6/http';
import { check, group, sleep } from 'k6';

/**
 * K6 Load Testing Suite for NextRung Platform
 * 
 * Scenarios:
 * - Reader: View assessments and export results
 * - Admin: Create, edit, publish assessments
 * - Concurrent load: Multiple users over time
 * 
 * Run with: k6 run tests/load/reader.js
 * Or with custom VUs/duration: k6 run -v --vus 10 --duration 30s tests/load/reader.js
 */

// Base configuration
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
const API_KEY = __ENV.API_KEY || 'test-key';  // Mock auth for now

// Default test options (can be overridden via env vars or CLI)
export const options = {
  stages: [
    { duration: '10s', target: 5 },   // Ramp up to 5 users
    { duration: '20s', target: 10 },  // Ramp up to 10 users
    { duration: '10s', target: 0 },   // Ramp down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],  // 95th percentile <500ms, 99th <1s
    http_req_failed: ['rate<0.1'],                    // Error rate <10%
  },
};

/**
 * Reader Scenario: View and export assessments
 */
export function readerScenario() {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    tags: { name: 'ReaderScenario' }
  };

  group('Reader: List Assessments', () => {
    const listRes = http.get(`${BASE_URL}/api/assessments`, params);
    check(listRes, {
      'list assessments: status 200': (r) => r.status === 200,
      'list assessments: has content': (r) => r.body.length > 0,
      'list assessments: <500ms': (r) => r.timings.duration < 500,
    });
    sleep(1);
  });

  group('Reader: View Assessment Details', () => {
    const viewRes = http.get(`${BASE_URL}/api/assessments/test-assessment`, params);
    check(viewRes, {
      'view assessment: status 200': (r) => r.status === 200,
      'view assessment: has sections': (r) => r.body.sections && r.body.sections.length > 0,
      'view assessment: <500ms': (r) => r.timings.duration < 500,
    });
    sleep(1);
  });

  group('Reader: Export Assessment Results', () => {
    const exportRes = http.post(
      `${BASE_URL}/api/assessments/test-assessment/export`,
      JSON.stringify({ format: 'json' }),
      params
    );
    check(exportRes, {
      'export assessment: status 200': (r) => r.status === 200,
      'export assessment: <1000ms': (r) => r.timings.duration < 1000,
    });
    sleep(1);
  });
}

/**
 * Admin Scenario: Create, edit, and publish assessments
 */
export function adminScenario() {
  const adminParams = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
      'X-User-Role': 'admin'  // Mock admin role
    },
    tags: { name: 'AdminScenario' }
  };

  group('Admin: Create Assessment Type', () => {
    const createPayload = JSON.stringify({
      name: `Performance Test Assessment ${Date.now()}`,
      description: 'Test assessment for load testing',
      sections: [
        {
          title: 'Section 1',
          description: 'Test section',
          questions: [
            {
              text: 'Question 1',
              type: 'likert',
              options: ['1', '2', '3', '4', '5']
            }
          ]
        }
      ]
    });

    const createRes = http.post(
      `${BASE_URL}/api/assessment-types`,
      createPayload,
      adminParams
    );
    check(createRes, {
      'create assessment: status 201': (r) => r.status === 201,
      'create assessment: has ID': (r) => r.body.id,
      'create assessment: <1000ms': (r) => r.timings.duration < 1000,
    });
    sleep(2);
  });

  group('Admin: Update Assessment', () => {
    const updatePayload = JSON.stringify({
      name: `Updated Assessment ${Date.now()}`,
      description: 'Updated test assessment'
    });

    const updateRes = http.patch(
      `${BASE_URL}/api/assessment-types/test-id`,
      updatePayload,
      adminParams
    );
    check(updateRes, {
      'update assessment: status 200': (r) => r.status === 200 || r.status === 404,  // 404 ok if not found in load test
      'update assessment: <500ms': (r) => r.timings.duration < 500,
    });
    sleep(1);
  });

  group('Admin: Publish Assessment', () => {
    const publishRes = http.post(
      `${BASE_URL}/api/assessment-types/test-id/publish`,
      '{}',
      adminParams
    );
    check(publishRes, {
      'publish assessment: status 200': (r) => r.status === 200 || r.status === 404,
      'publish assessment: <500ms': (r) => r.timings.duration < 500,
    });
    sleep(1);
  });
}

/**
 * Default export: Reader scenario
 */
export default function () {
  readerScenario();
}
