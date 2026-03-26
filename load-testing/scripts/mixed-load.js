/**
 * Mixed Load — k6 load test scenario
 *
 * Combined workload simulating realistic traffic distribution:
 *   60% readers  — browsing assessments and docs
 *   30% contributors — creating and submitting assessments
 *   10% admins  — managing users/teams/groups
 *
 * Run:
 *   k6 run load-testing/scripts/mixed-load.js
 *   k6 run --env K6_BASE_URL=https://staging.example.com load-testing/scripts/mixed-load.js
 *   k6 run --env K6_VUS=100 --env K6_DURATION=5m load-testing/scripts/mixed-load.js
 */

import http from 'k6/http';
import { sleep, check, group } from 'k6';
import {
  BASE_URL,
  authHeaders,
  checkResponse,
  thinkTime,
  randomItem,
  ASSESSMENT_TYPES,
} from './helpers.js';

// ---------------------------------------------------------------------------
// Options — configurable via environment variables
// ---------------------------------------------------------------------------

const MAX_VUS = parseInt(__ENV.K6_VUS || '50', 10);

export const options = {
  scenarios: {
    mixed: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: MAX_VUS },   // ramp 0 → MAX_VUS over 1 min
        { duration: '2m', target: MAX_VUS },   // hold at MAX_VUS for 2 min
        { duration: '30s', target: 0 },        // ramp down over 30s
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    'http_req_duration{role:reader}': ['p(95)<400'],
    'http_req_duration{role:contributor}': ['p(95)<600'],
    'http_req_duration{role:admin}': ['p(95)<800'],
  },
};

// ---------------------------------------------------------------------------
// Role selection — weighted random based on VU id
// ---------------------------------------------------------------------------

function getRole() {
  // Deterministic per-VU so the role stays consistent across iterations
  const bucket = __VU % 10;
  if (bucket < 6) return 'reader';       // 60%
  if (bucket < 9) return 'contributor';   // 30%
  return 'admin';                          // 10%
}

// ---------------------------------------------------------------------------
// Reader flow
// ---------------------------------------------------------------------------

function readerFlow(params) {
  group('Reader — browse assessments', () => {
    const listRes = http.get(`${BASE_URL}/api/v1/assessments`, {
      ...params,
      tags: { role: 'reader' },
    });
    checkResponse(listRes, 'GET /assessments');
    sleep(thinkTime(2, 5));

    const typesRes = http.get(`${BASE_URL}/api/v1/assessment-types/available`, {
      ...params,
      tags: { role: 'reader' },
    });
    checkResponse(typesRes, 'GET /assessment-types/available');
    sleep(thinkTime(2, 5));

    // Try to view a specific assessment
    let assessmentId = 'load-test-placeholder';
    try {
      const assessments = JSON.parse(listRes.body);
      if (Array.isArray(assessments) && assessments.length > 0) {
        assessmentId = assessments[Math.floor(Math.random() * assessments.length)].id;
      }
    } catch (_) {
      // use placeholder
    }

    const detailRes = http.get(`${BASE_URL}/api/v1/assessments/${assessmentId}`, {
      ...params,
      tags: { role: 'reader' },
    });
    checkResponse(detailRes, 'GET /assessments/:id');
    sleep(thinkTime(2, 5));

    const faqRes = http.get(`${BASE_URL}/api/v1/documentation/faqs`, {
      ...params,
      tags: { role: 'reader' },
    });
    checkResponse(faqRes, 'GET /documentation/faqs');
    sleep(thinkTime(2, 5));
  });
}

// ---------------------------------------------------------------------------
// Contributor flow
// ---------------------------------------------------------------------------

function contributorFlow(params) {
  group('Contributor — create & submit assessment', () => {
    // Create instance
    const payload = JSON.stringify({
      assessmentType: randomItem(ASSESSMENT_TYPES),
      name: `k6-mixed-${Date.now()}-${__VU}`,
    });
    const createRes = http.post(
      `${BASE_URL}/api/v1/assessment-instances`,
      payload,
      { ...params, tags: { role: 'contributor' } },
    );
    check(createRes, {
      'POST /assessment-instances — created': (r) =>
        r.status === 200 || r.status === 201,
    });
    sleep(thinkTime(5, 10));

    let instanceId = null;
    try {
      const body = JSON.parse(createRes.body);
      instanceId = body.id || body._id;
    } catch (_) {
      // skip rest if creation failed
    }

    if (!instanceId) return;

    // Save responses
    const savePayload = JSON.stringify({
      responses: { section1: { q1: 3, q2: 4 } },
    });
    const saveRes = http.put(
      `${BASE_URL}/api/v1/assessment-instances/${instanceId}`,
      savePayload,
      { ...params, tags: { role: 'contributor' } },
    );
    checkResponse(saveRes, 'PUT /assessment-instances/:id');
    sleep(thinkTime(5, 10));

    // Submit
    const submitRes = http.post(
      `${BASE_URL}/api/v1/assessment-instances/${instanceId}/submit`,
      JSON.stringify({}),
      { ...params, tags: { role: 'contributor' } },
    );
    check(submitRes, {
      'POST /assessment-instances/:id/submit — ok': (r) => r.status === 200,
    });
    sleep(thinkTime(2, 3));
  });
}

// ---------------------------------------------------------------------------
// Admin flow
// ---------------------------------------------------------------------------

function adminFlow(params) {
  group('Admin — manage platform', () => {
    const usersRes = http.get(`${BASE_URL}/api/v1/admin/users`, {
      ...params,
      tags: { role: 'admin' },
    });
    checkResponse(usersRes, 'GET /admin/users');
    sleep(thinkTime(3, 5));

    const teamsRes = http.get(`${BASE_URL}/api/v1/admin/teams`, {
      ...params,
      tags: { role: 'admin' },
    });
    checkResponse(teamsRes, 'GET /admin/teams');
    sleep(thinkTime(3, 5));

    const groupsRes = http.get(`${BASE_URL}/api/v1/groups`, {
      ...params,
      tags: { role: 'admin' },
    });
    checkResponse(groupsRes, 'GET /groups');
    sleep(thinkTime(3, 5));

    // Seed only on first iteration per VU to avoid data churn
    if (__ITER === 0) {
      const seedRes = http.post(
        `${BASE_URL}/api/v1/admin/seed`,
        JSON.stringify({}),
        { ...params, tags: { role: 'admin' } },
      );
      check(seedRes, {
        'POST /admin/seed — ok': (r) => r.status === 200,
      });
      sleep(thinkTime(3, 5));
    }
  });
}

// ---------------------------------------------------------------------------
// Main VU function — dispatches based on role
// ---------------------------------------------------------------------------

export default function () {
  const params = { headers: authHeaders() };
  const role = getRole();

  switch (role) {
    case 'reader':
      readerFlow(params);
      break;
    case 'contributor':
      contributorFlow(params);
      break;
    case 'admin':
      adminFlow(params);
      break;
  }
}
