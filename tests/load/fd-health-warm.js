/**
 * K6: Front Door → ACA /health warm-path budget (#607)
 *
 * Distinguishes cold origin vs steady-state:
 *  1) Single cold probe (informational; may be multi-second if min_replicas=0)
 *  2) Warm-up stage
 *  3) Steady stage with p95 < 500ms / p99 < 1000ms thresholds
 *
 * Usage:
 *   $env:BASE_URL = "https://<front-door-host>"
 *   k6 run tests/load/fd-health-warm.js
 *
 * Never pass secrets, resource IDs, or connection strings.
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const coldTrend = new Trend('health_cold_duration', true);
const warmTrend = new Trend('health_warm_duration', true);

export const options = {
  scenarios: {
    steady: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '15s', target: 5 }, // warm-up
        { duration: '45s', target: 10 }, // steady
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '5s',
      exec: 'steadyHealth',
    },
  },
  thresholds: {
    // Steady-window only (custom metric) — cold probe is excluded
    health_warm_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'],
  },
};

function healthUrl() {
  const base = (__ENV.BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
  return `${base}/health`;
}

export function setup() {
  const url = healthUrl();
  console.log(`FD/ACA health warm-path test → ${url}`);

  const cold = http.get(url, { tags: { phase: 'cold' } });
  coldTrend.add(cold.timings.duration);
  console.log(
    `cold_probe status=${cold.status} duration_ms=${cold.timings.duration.toFixed(0)}`
  );

  check(cold, {
    'cold probe: status is 200 (origin reachable)': (r) => r.status === 200,
  });

  // Brief pause so a scaled-from-zero replica can finish starting before steady
  sleep(3);

  return { url };
}

export function steadyHealth(data) {
  const url = (data && data.url) || healthUrl();
  const res = http.get(url, { tags: { phase: 'warm' } });
  warmTrend.add(res.timings.duration);

  check(res, {
    'warm: status 200': (r) => r.status === 200,
    'warm: body has status': (r) => String(r.body || '').includes('status'),
    'warm: duration < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(1);
}

export function teardown(data) {
  console.log(
    `Completed warm-path health test against ${(data && data.url) || healthUrl()}`
  );
  console.log(
    'Record cold_probe duration and health_warm_duration p95 in docs/PERFORMANCE_BASELINES.md'
  );
}
