/**
 * Contributor Assessment — k6 load test scenario
 *
 * Simulates a contributor creating an assessment instance,
 * saving responses incrementally, and submitting the final result.
 *
 * Run:
 *   k6 run load-testing/scripts/contributor-assessment.js
 *   k6 run --env K6_BASE_URL=https://staging.example.com load-testing/scripts/contributor-assessment.js
 */

import http from 'k6/http';
import { sleep, check } from 'k6';
import {
  BASE_URL,
  authHeaders,
  checkResponse,
  thinkTime,
  buildAssessmentPayload,
  buildInstancePayload,
} from './helpers.js';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export const options = {
  scenarios: {
    contributor: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 5 },
        { duration: '2m', target: 5 },
        { duration: '15s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

// ---------------------------------------------------------------------------
// Virtual user flow
// ---------------------------------------------------------------------------

export default function () {
  const params = { headers: authHeaders() };

  // 1. Browse available types first (realistic pre-step)
  const typesRes = http.get(`${BASE_URL}/api/v1/assessment-types/available`, params);
  checkResponse(typesRes, 'GET /assessment-types/available');
  sleep(thinkTime(2, 3));

  // 2. Create a new assessment instance
  const instancePayload = JSON.stringify({
    assessmentType: 'coecheck',
    name: `k6-instance-${Date.now()}-${__VU}`,
  });
  const createRes = http.post(
    `${BASE_URL}/api/v1/assessment-instances`,
    instancePayload,
    params,
  );
  check(createRes, {
    'POST /assessment-instances — status 200 or 201': (r) =>
      r.status === 200 || r.status === 201,
  });

  let instanceId = null;
  try {
    const body = JSON.parse(createRes.body);
    instanceId = body.id || body._id;
  } catch (_) {
    // instance creation may have failed — continue with placeholder
  }
  sleep(thinkTime(5, 10));

  if (!instanceId) {
    return; // can't continue without an instance
  }

  // 3. Save responses (simulate filling sections incrementally)
  for (let section = 1; section <= 3; section++) {
    const savePayload = JSON.stringify({
      responses: {
        [`section${section}`]: {
          q1: section * 2,
          q2: section * 3,
          q3: section,
        },
      },
    });
    const saveRes = http.put(
      `${BASE_URL}/api/v1/assessment-instances/${instanceId}`,
      savePayload,
      params,
    );
    checkResponse(saveRes, `PUT /assessment-instances/:id (section ${section})`);
    sleep(thinkTime(5, 10));
  }

  // 4. Submit the completed assessment
  const submitRes = http.post(
    `${BASE_URL}/api/v1/assessment-instances/${instanceId}/submit`,
    JSON.stringify({}),
    params,
  );
  check(submitRes, {
    'POST /assessment-instances/:id/submit — status 200': (r) => r.status === 200,
  });
  sleep(thinkTime(2, 3));
}
