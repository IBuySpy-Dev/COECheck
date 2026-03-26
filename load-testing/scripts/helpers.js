/**
 * Shared helpers for k6 load test scripts.
 *
 * Usage (from any scenario script):
 *   import { BASE_URL, authHeaders, checkResponse, randomId } from './helpers.js';
 */

import { check } from 'k6';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/** Base URL of the application under test. Override with K6_BASE_URL env var. */
export const BASE_URL = __ENV.K6_BASE_URL || 'http://localhost:3001';

/** Bearer token for authenticated requests. Leave empty for dev/mock auth. */
const AUTH_TOKEN = __ENV.K6_AUTH_TOKEN || '';

// ---------------------------------------------------------------------------
// Request helpers
// ---------------------------------------------------------------------------

/**
 * Returns common request headers including auth when a token is available.
 * @param {object} [extra] Additional headers to merge.
 * @returns {object} Headers object suitable for k6 http params.
 */
export function authHeaders(extra = {}) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...extra,
  };
  if (AUTH_TOKEN) {
    headers['Authorization'] = `Bearer ${AUTH_TOKEN}`;
  }
  return headers;
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

/**
 * Run standard checks against an HTTP response.
 * @param {import('k6/http').RefinedResponse} res  k6 response object.
 * @param {string} name  Human-readable label for the check group.
 * @param {number} [expectedStatus=200] Expected HTTP status code.
 */
export function checkResponse(res, name, expectedStatus = 200) {
  check(res, {
    [`${name} — status ${expectedStatus}`]: (r) => r.status === expectedStatus,
    [`${name} — response time < 500ms`]: (r) => r.timings.duration < 500,
  });
}

// ---------------------------------------------------------------------------
// Data generators
// ---------------------------------------------------------------------------

/**
 * Generate a random UUID-like string (not cryptographically secure).
 * @returns {string}
 */
export function randomId() {
  const hex = () =>
    Math.floor(Math.random() * 0x10000)
      .toString(16)
      .padStart(4, '0');
  return `${hex()}${hex()}-${hex()}-${hex()}-${hex()}-${hex()}${hex()}${hex()}`;
}

/**
 * Pick a random element from an array.
 * @template T
 * @param {T[]} arr
 * @returns {T}
 */
export function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Sleep for a random duration between min and max seconds.
 * Wraps k6 `sleep` for convenience.
 * @param {number} min Minimum seconds.
 * @param {number} max Maximum seconds.
 */
export function thinkTime(min, max) {
  const duration = min + Math.random() * (max - min);
  // k6 sleep is imported at the call site so we return the value instead
  return duration;
}

// ---------------------------------------------------------------------------
// Assessment types available in the system
// ---------------------------------------------------------------------------

export const ASSESSMENT_TYPES = [
  'coecheck',
  'ghskills',
  'appseskills',
  'dataseskills',
  'infraeskills',
  'semanagerskills',
  'azureseskills',
  'devproductivity',
];

/**
 * Build a minimal assessment payload for POST /api/v1/assessments.
 * @param {string} [typeKey] Assessment type key (random if omitted).
 * @returns {object}
 */
export function buildAssessmentPayload(typeKey) {
  const type = typeKey || randomItem(ASSESSMENT_TYPES);
  return {
    name: `k6-load-test-${Date.now()}`,
    assessmentType: type,
    description: 'Created by k6 load test',
  };
}

/**
 * Build a minimal assessment instance payload.
 * @param {string} assessmentId Parent assessment ID.
 * @returns {object}
 */
export function buildInstancePayload(assessmentId) {
  return {
    assessmentId,
    responses: {},
  };
}
