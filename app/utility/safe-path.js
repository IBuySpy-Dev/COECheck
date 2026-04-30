'use strict';

const path = require('path');

/**
 * Resolves user-supplied path segments against a base directory and ensures
 * the result does not escape outside the base. Returns the resolved absolute
 * path on success, or null if traversal is detected.
 *
 * @param {string} baseDir - Absolute path to the allowed root directory
 * @param {...string} segments - Untrusted path segments to join and resolve
 * @returns {string|null} Resolved path within baseDir, or null if invalid
 */
function safePath(baseDir, ...segments) {
  // Decode percent-encoded characters (e.g., %2e%2e → ..)
  const decoded = segments.map(seg => {
    try {
      return decodeURIComponent(seg);
    } catch {
      return seg;
    }
  });

  // Reject any segment that contains path traversal or is an absolute path
  for (const seg of decoded) {
    if (seg.includes('..') || path.isAbsolute(seg)) {
      return null;
    }
    // Also block backslash traversal on Windows
    if (seg.includes('\\')) {
      return null;
    }
  }

  const resolved = path.resolve(baseDir, ...decoded);
  const normalizedBase = path.resolve(baseDir) + path.sep;

  // The resolved path must start with the base directory (or be the base itself)
  if (resolved !== path.resolve(baseDir) && !resolved.startsWith(normalizedBase)) {
    return null;
  }

  return resolved;
}

// Allowlisted assessment types used across schema and UI routes
const VALID_ASSESSMENT_TYPES = [
  'coecheck',
  'ghskills',
  'appseskills',
  'dataseskills',
  'infraeskills',
  'semanagerskills',
  'azureseskills',
  'devproductivity'
];

module.exports = { safePath, VALID_ASSESSMENT_TYPES };
