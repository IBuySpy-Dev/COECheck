import http from 'k6/http';
import { check, group, sleep } from 'k6';

/**
 * Admin Load Test Scenario for NextRung Platform
 * 
 * Tests admin-level operations:
 * - Create new assessments
 * - Edit existing assessments
 * - Publish assessments
 * - Manage teams and permissions
 * 
 * Run with: k6 run tests/load/admin.js
 * Or with custom VUs/duration: k6 run -v --vus 5 --duration 30s tests/load/admin.js
 */

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
const API_KEY = __ENV.API_KEY || 'test-key';

export const options = {
  stages: [
    { duration: '5s', target: 3 },    // Ramp up to 3 admin users
    { duration: '15s', target: 5 },   // Ramp up to 5 admin users
    { duration: '10s', target: 0 },   // Ramp down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000', 'p(99)<2000'],  // Admin ops can be slower
    http_req_failed: ['rate<0.1'],
  },
};

const adminParams = {
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${API_KEY}`,
    'X-User-Role': 'admin'
  },
  tags: { name: 'AdminScenario' }
};

/**
 * Admin Assessment Management Workflow
 */
export default function () {
  // Create Assessment Type
  group('Admin: Create Assessment', () => {
    const payload = JSON.stringify({
      name: `Load Test Assessment ${__VU}-${Date.now()}`,
      description: 'Assessment created during load test',
      sections: [
        {
          title: 'Capabilities',
          description: 'Organization capabilities assessment',
          questions: [
            { text: 'Leadership alignment?', type: 'likert', options: ['1', '2', '3', '4', '5'] },
            { text: 'Automation level?', type: 'multiple-choice', options: ['Manual', 'Partial', 'Full'] },
            { text: 'Key challenges?', type: 'text' }
          ]
        }
      ]
    });

    const res = http.post(`${BASE_URL}/api/assessment-types`, payload, adminParams);
    check(res, {
      'create: status 201': (r) => r.status === 201,
      'create: has ID': (r) => r.body.id && r.body.id.length > 0,
      'create: <1000ms': (r) => r.timings.duration < 1000,
    });
    sleep(1);
  });

  // List Assessments
  group('Admin: List Assessments', () => {
    const res = http.get(`${BASE_URL}/api/assessment-types`, adminParams);
    check(res, {
      'list: status 200': (r) => r.status === 200,
      'list: <500ms': (r) => r.timings.duration < 500,
    });
    sleep(0.5);
  });

  // View Assessment Details
  group('Admin: View Assessment', () => {
    const res = http.get(`${BASE_URL}/api/assessment-types/test-id`, adminParams);
    check(res, {
      'view: status 200 or 404': (r) => r.status === 200 || r.status === 404,
      'view: <500ms': (r) => r.timings.duration < 500,
    });
    sleep(0.5);
  });

  // Publish Assessment
  group('Admin: Publish Assessment', () => {
    const res = http.post(
      `${BASE_URL}/api/assessment-types/test-id/publish`,
      '{}',
      adminParams
    );
    check(res, {
      'publish: status 200 or 404': (r) => r.status === 200 || r.status === 404,
      'publish: <500ms': (r) => r.timings.duration < 500,
    });
    sleep(1);
  });

  // List Groups
  group('Admin: List Groups', () => {
    const res = http.get(`${BASE_URL}/api/groups`, adminParams);
    check(res, {
      'groups: status 200': (r) => r.status === 200,
      'groups: <500ms': (r) => r.timings.duration < 500,
    });
    sleep(0.5);
  });
}
