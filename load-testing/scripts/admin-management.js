/**
 * Admin Management — k6 load test scenario
 *
 * Simulates an admin user managing users, teams, and groups,
 * including the heavy seed operation.
 *
 * Run:
 *   k6 run load-testing/scripts/admin-management.js
 *   k6 run --env K6_BASE_URL=https://staging.example.com load-testing/scripts/admin-management.js
 */

import http from 'k6/http';
import { sleep, check } from 'k6';
import { BASE_URL, authHeaders, checkResponse, thinkTime } from './helpers.js';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export const options = {
  scenarios: {
    admin: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '20s', target: 3 },
        { duration: '2m', target: 3 },
        { duration: '10s', target: 0 },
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

  // 1. List users
  const usersRes = http.get(`${BASE_URL}/api/v1/admin/users`, params);
  checkResponse(usersRes, 'GET /admin/users');
  sleep(thinkTime(3, 5));

  // 2. List teams
  const teamsRes = http.get(`${BASE_URL}/api/v1/admin/teams`, params);
  checkResponse(teamsRes, 'GET /admin/teams');
  sleep(thinkTime(3, 5));

  // 3. List groups
  const groupsRes = http.get(`${BASE_URL}/api/v1/groups`, params);
  checkResponse(groupsRes, 'GET /groups');
  sleep(thinkTime(3, 5));

  // 4. Check database status
  const dbStatusRes = http.get(`${BASE_URL}/api/v1/admin/database-status`, params);
  checkResponse(dbStatusRes, 'GET /admin/database-status');
  sleep(thinkTime(3, 5));

  // 5. Check seed status
  const seedStatusRes = http.get(`${BASE_URL}/api/v1/admin/seed/status`, params);
  checkResponse(seedStatusRes, 'GET /admin/seed/status');
  sleep(thinkTime(3, 5));

  // 6. View admin config
  const configRes = http.get(`${BASE_URL}/api/v1/admin/config`, params);
  checkResponse(configRes, 'GET /admin/config');
  sleep(thinkTime(3, 5));

  // 7. Trigger seed (heavy operation) — only on first iteration to avoid
  //    hammering the seed endpoint which resets data.
  if (__ITER === 0) {
    const seedRes = http.post(
      `${BASE_URL}/api/v1/admin/seed`,
      JSON.stringify({}),
      params,
    );
    check(seedRes, {
      'POST /admin/seed — status 200': (r) => r.status === 200,
      'POST /admin/seed — response time < 10s': (r) => r.timings.duration < 10000,
    });
    sleep(thinkTime(3, 5));
  }

  // 8. List admin FAQs
  const faqsRes = http.get(`${BASE_URL}/api/v1/admin/faqs`, params);
  checkResponse(faqsRes, 'GET /admin/faqs');
  sleep(thinkTime(3, 5));
}
