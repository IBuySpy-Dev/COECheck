/**
 * PII (Personally Identifiable Information) Detection & Masking
 *
 * Detects and masks common PII patterns in assessment responses
 * to prevent sensitive data exposure in logs and storage.
 *
 * Masked patterns:
 * - Social Security Numbers (SSN): XXX-XX-1234
 * - Email addresses: user@[REDACTED]
 * - Credit card numbers: ****-****-****-1234
 * - Phone numbers: (XXX) XXX-4567
 * - IP addresses: XXX.XXX.XXX.123
 * - API keys and tokens: [KEY-REDACTED-...abc]
 */

const { logger } = require('./logger');

/**
 * PII detection patterns (regex with capture groups for masking)
 */
const PII_PATTERNS = {
  // Social Security Number: XXX-XX-XXXX or XXXXXXXXX
  ssn: {
    pattern: /\b(?:\d{3}-\d{2}-(\d{4})|\d{3}\s\d{2}\s(\d{4})|\b(\d{9})\b)/g,
    mask: (match, g1, g2, g3) => {
      const lastFour = g1 || g2 || (g3 ? g3.slice(-4) : '0000');
      return `XXX-XX-${lastFour}`;
    },
    name: 'SSN',
  },

  // Email address: user@domain.com -> user@[REDACTED]
  email: {
    pattern: /\b([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
    mask: (match, localPart) => `${localPart}@[REDACTED]`,
    name: 'Email',
  },

  // Credit card: 16-digit or XXXX-XXXX-XXXX-4567
  creditCard: {
    pattern: /\b(?:\d{4}[-\s]?){3}(\d{4})\b/g,
    mask: (match, lastFour) => `****-****-****-${lastFour}`,
    name: 'Credit Card',
  },

  // US Phone: (XXX) XXX-XXXX or XXX-XXX-4567
  phoneNumber: {
    pattern: /\b(?:\(\d{3}\)\s*)?(\d{3})[.-]?(\d{4})\b/g,
    mask: (match, areaCode, lastFour) => `(XXX) XXX-${lastFour}`,
    name: 'Phone',
  },

  // IPv4 address: 192.168.1.123 -> 192.168.1.[REDACTED]
  ipv4: {
    pattern: /\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g,
    mask: (match) => {
      const parts = match.split('.');
      return `${parts[0]}.${parts[1]}.${parts[2]}.[REDACTED]`;
    },
    name: 'IPv4',
  },

  // API keys and tokens (long base64-like strings): abc123def456ghi789jkl -> [KEY-REDACTED-...jkl]
  apiKey: {
    pattern: /(?:api[_-]?key|token|secret|bearer|authorization)[\s:=']*([a-zA-Z0-9_\-\.]{20,})/gi,
    mask: (match, key) => {
      const lastChars = key.slice(-3);
      return `[KEY-REDACTED-...${lastChars}]`;
    },
    name: 'API Key',
  },

  // Database connection strings (simplified)
  connectionString: {
    pattern: /(?:password|passwd|pwd|secret)[\s:=']*([^;\s'"]+[^;\s'"];?)/gi,
    mask: () => `[CONNECTION-REDACTED]`,
    name: 'Connection String',
  },
};

/**
 * Detects PII patterns in a string and returns detection results.
 *
 * @param {string} text - Text to scan for PII
 * @param {Object} options - Options for detection
 * @returns {Array} Array of detected PII matches with pattern name and location
 */
function detectPII(text, options = {}) {
  if (!text || typeof text !== 'string') {
    return [];
  }

  const { logDetections = true } = options;
  const detections = [];

  Object.entries(PII_PATTERNS).forEach(([patternKey, patternObj]) => {
    let match;
    // Reset regex lastIndex for each pattern
    patternObj.pattern.lastIndex = 0;

    while ((match = patternObj.pattern.exec(text)) !== null) {
      detections.push({
        type: patternObj.name,
        pattern: patternKey,
        position: match.index,
        matched: match[0].substring(0, Math.min(match[0].length, 10)), // First 10 chars
      });
    }
  });

  if (detections.length > 0 && logDetections) {
    logger.warn('PII detected in text', {
      detectionCount: detections.length,
      types: [...new Set(detections.map(d => d.type))],
      samples: detections.slice(0, 3).map(d => `${d.type} at position ${d.position}`),
    });
  }

  return detections;
}

/**
 * Masks all PII patterns in a string, returning a redacted version.
 *
 * @param {string} text - Text to mask
 * @param {Object} options - Options for masking
 * @returns {string} Text with PII masked
 */
function maskPII(text, options = {}) {
  if (!text || typeof text !== 'string') {
    return text;
  }

  const { logMasking = false } = options;
  let masked = text;
  let maskCount = 0;

  Object.entries(PII_PATTERNS).forEach(([patternKey, patternObj]) => {
    const matches = masked.match(patternObj.pattern) || [];
    if (matches.length > 0) {
      masked = masked.replace(patternObj.pattern, patternObj.mask);
      maskCount += matches.length;
    }
  });

  if (maskCount > 0 && logMasking) {
    logger.info('PII masked in text', {
      maskCount,
      textLength: text.length,
    });
  }

  return masked;
}

/**
 * Recursively masks PII in an object (deep scan).
 * Creates a new object with PII masked in all string values.
 *
 * @param {*} value - Object, array, or value to mask
 * @param {Object} options - Options for masking
 * @returns {*} Deep copy with PII masked
 */
function maskPIIInObject(value, options = {}) {
  if (value === null || value === undefined) {
    return value;
  }

  // String: mask directly
  if (typeof value === 'string') {
    return maskPII(value, options);
  }

  // Array: recurse on each element
  if (Array.isArray(value)) {
    return value.map(item => maskPIIInObject(item, options));
  }

  // Object: recurse on each property
  if (typeof value === 'object') {
    const masked = {};
    Object.keys(value).forEach((key) => {
      masked[key] = maskPIIInObject(value[key], options);
    });
    return masked;
  }

  // Primitive: return as-is
  return value;
}

/**
 * Assessment-specific PII masking: masks PII in response text
 * while preserving structure (id, key, level fields stay intact).
 *
 * @param {Object} assessment - Assessment object from AI response
 * @param {Object} options - Options
 * @returns {Object} Assessment with PII masked in descriptions/text
 */
function maskPIIInAssessment(assessment, options = {}) {
  if (!assessment || typeof assessment !== 'object') {
    return assessment;
  }

  const { logMasking = false } = options;
  const masked = JSON.parse(JSON.stringify(assessment)); // Deep clone

  // Mask title and description at root level
  if (masked.title) masked.title = maskPII(masked.title, { logMasking: false });
  if (masked.description) masked.description = maskPII(masked.description, { logMasking: false });

  // Recurse through sections
  if (Array.isArray(masked.sections)) {
    masked.sections.forEach((section) => {
      if (section.title) section.title = maskPII(section.title, { logMasking: false });
      if (section.description) section.description = maskPII(section.description, { logMasking: false });

      // Recurse through questions
      if (Array.isArray(section.questions)) {
        section.questions.forEach((question) => {
          if (question.text) question.text = maskPII(question.text, { logMasking: false });
          if (question.description) question.description = maskPII(question.description, { logMasking: false });

          // Recurse through rubric levels
          if (Array.isArray(question.rubricLevels)) {
            question.rubricLevels.forEach((level) => {
              if (level.description) level.description = maskPII(level.description, { logMasking: false });
            });
          }
        });
      }
    });
  }

  if (logMasking) {
    logger.info('PII masked in assessment', { assessmentId: assessment.id });
  }

  return masked;
}

module.exports = {
  detectPII,
  maskPII,
  maskPIIInObject,
  maskPIIInAssessment,
  PII_PATTERNS,
};
