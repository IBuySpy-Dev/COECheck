/**
 * Reader Browsing — k6 load test scenario
 *
 * Simulates a read-only user browsing assessments, viewing types,
 * reading FAQs, and checking individual assessment details.
 *
 * Run:
 *   k6 run load-testing/scripts/reader-browsing.js
 *   k6 run --env K6_BASE_URL=https://staging.example.com load-testing/scripts/reader-browsing.js
 */

import http from 'k6/http';
import { sleep } from 'k6';
import { BASE_URL, authHeaders, checkResponse, thinkTime } from './helpers.js';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export const options = {
  scenarios: {
    reader: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 10 },  // ramp up
        { duration: '2m', target: 10 },   // hold
        { duration: '15s', target: 0 },   // ramp down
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

  // 1. List assessments
  const listRes = http.get(`${BASE_URL}/api/v1/assessments`, params);
  checkResponse(listRes, 'GET /assessments');
  sleep(thinkTime(2, 5));

  // 2. Available assessment types
  const typesRes = http.get(`${BASE_URL}/api/v1/assessment-types/available`, params);
  checkResponse(typesRes, 'GET /assessment-types/available');
  sleep(thinkTime(2, 5));

  // 3. View a specific assessment (pick from list if possible)
  let assessmentId = 'load-test-placeholder';
  try {
    const assessments = JSON.parse(listRes.body);
    if (Array.isArray(assessments) && assessments.length > 0) {
      assessmentId = assessments[Math.floor(Math.random() * assessments.length)].id;
    }
  } catch (_) {
    // use placeholder
  }
  const detailRes = http.get(`${BASE_URL}/api/v1/assessments/${assessmentId}`, params);
  checkResponse(detailRes, 'GET /assessments/:id');
  sleep(thinkTime(2, 5));

  // 4. Read FAQs
  const faqRes = http.get(`${BASE_URL}/api/v1/documentation/faqs`, params);
  checkResponse(faqRes, 'GET /documentation/faqs');
  sleep(thinkTime(2, 5));

  // 5. Check assessment summary (bonus endpoint)
  const summaryRes = http.get(`${BASE_URL}/api/v1/assessments/${assessmentId}/summary`, params);
  checkResponse(summaryRes, 'GET /assessments/:id/summary');
  sleep(thinkTime(2, 5));
}
