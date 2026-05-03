/**
 * Assessment Response Validator
 *
 * Validates Azure OpenAI assessment responses against a JSON schema
 * before returning to the frontend. Catches invalid, incomplete, or
 * malformed responses and logs them for debugging.
 */

const { logger } = require('./logger');

/**
 * Assessment response schema — defines the expected shape of AI-generated
 * assessment schemas returned from Azure OpenAI.
 */
const ASSESSMENT_SCHEMA = {
  type: 'object',
  required: ['title', 'description', 'sections'],
  properties: {
    title: {
      type: 'string',
      minLength: 1,
      maxLength: 255,
      description: 'Assessment title',
    },
    description: {
      type: 'string',
      minLength: 1,
      maxLength: 2000,
      description: 'Assessment description',
    },
    sections: {
      type: 'array',
      minItems: 1,
      maxItems: 20,
      items: {
        type: 'object',
        required: ['key', 'title', 'description', 'questions'],
        properties: {
          key: {
            type: 'string',
            pattern: '^[a-z0-9-]+$',
            minLength: 1,
            maxLength: 100,
            description: 'Kebab-case identifier',
          },
          title: {
            type: 'string',
            minLength: 1,
            maxLength: 255,
            description: 'Section title',
          },
          description: {
            type: 'string',
            maxLength: 1000,
            description: 'Section description',
          },
          weight: {
            type: 'number',
            minimum: 0.1,
            maximum: 10,
            description: 'Section weight for scoring',
          },
          questions: {
            type: 'array',
            minItems: 1,
            maxItems: 50,
            items: {
              type: 'object',
              required: ['key', 'text', 'rubricLevels'],
              properties: {
                key: {
                  type: 'string',
                  pattern: '^[a-z0-9-]+$',
                  minLength: 1,
                  maxLength: 100,
                  description: 'Kebab-case identifier',
                },
                text: {
                  type: 'string',
                  minLength: 1,
                  maxLength: 500,
                  description: 'Question text',
                },
                description: {
                  type: 'string',
                  maxLength: 1000,
                  description: 'Question guidance or context',
                },
                weight: {
                  type: 'number',
                  minimum: 0.1,
                  maximum: 10,
                  description: 'Question weight for scoring',
                },
                rubricLevels: {
                  type: 'array',
                  minItems: 1,
                  maxItems: 10,
                  items: {
                    type: 'object',
                    required: ['level', 'label', 'description'],
                    properties: {
                      level: {
                        type: 'number', // JSON doesn't distinguish int/float, both are 'number'
                        minimum: 0,
                        maximum: 10,
                        description: 'Rubric level',
                      },
                      label: {
                        type: 'string',
                        minLength: 1,
                        maxLength: 100,
                        description: 'Rubric level label',
                      },
                      description: {
                        type: 'string',
                        minLength: 1,
                        maxLength: 500,
                        description: 'Rubric level description',
                      },
                    },
                  },
                  description: 'Maturity scale for this question',
                },
              },
            },
            description: 'Questions in this section',
          },
        },
      },
      description: 'Assessment sections',
    },
  },
};

/**
 * Validates a value against a simple JSON schema (subset of JSON Schema spec).
 * Used for basic type checking, required fields, string patterns, and array lengths.
 *
 * @param {*} value - The value to validate
 * @param {Object} schema - JSON schema object
 * @param {string} path - Current path in the object (for error messages)
 * @returns {Array<string>} Array of validation errors (empty if valid)
 */
function validateAgainstSchema(value, schema, path = 'root') {
  const errors = [];

  // Type validation
  if (schema.type) {
    const actualType = Array.isArray(value) ? 'array' : typeof value;
    if (actualType !== schema.type) {
      errors.push(
        `${path}: expected type ${schema.type}, got ${actualType}`
      );
      return errors; // Can't validate further if type is wrong
    }
  }

  // Required fields (for objects)
  if (schema.required && typeof value === 'object' && !Array.isArray(value)) {
    schema.required.forEach((field) => {
      if (!(field in value)) {
        errors.push(`${path}: missing required field ${field}`);
      }
    });
  }

  // String validations
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push(
        `${path}: string too short (${value.length} < ${schema.minLength})`
      );
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      errors.push(
        `${path}: string too long (${value.length} > ${schema.maxLength})`
      );
    }
    if (schema.pattern) {
      const regex = new RegExp(`^${schema.pattern}$`);
      if (!regex.test(value)) {
        errors.push(`${path}: does not match pattern ${schema.pattern}`);
      }
    }
  }

  // Number validations
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(`${path}: number too small (${value} < ${schema.minimum})`);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(`${path}: number too large (${value} > ${schema.maximum})`);
    }
  }

  // Array validations
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(
        `${path}: array too small (${value.length} < ${schema.minItems})`
      );
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errors.push(
        `${path}: array too large (${value.length} > ${schema.maxItems})`
      );
    }

    // Validate each item against itemSchema
    if (schema.items) {
      value.forEach((item, idx) => {
        const itemErrors = validateAgainstSchema(
          item,
          schema.items,
          `${path}[${idx}]`
        );
        errors.push(...itemErrors);
      });
    }
  }

  // Recursively validate nested objects
  if (
    typeof value === 'object' &&
    !Array.isArray(value) &&
    schema.properties
  ) {
    Object.keys(value).forEach((key) => {
      if (schema.properties[key]) {
        const nestedErrors = validateAgainstSchema(
          value[key],
          schema.properties[key],
          `${path}.${key}`
        );
        errors.push(...nestedErrors);
      }
    });
  }

  return errors;
}

/**
 * Validates an assessment response from Azure OpenAI.
 *
 * @param {Object} response - The response object from Azure OpenAI
 * @param {Object} options - Options for validation
 * @returns {Object} { valid: boolean, errors: Array<string> }
 */
function validateAssessmentResponse(response, options = {}) {
  const { logErrors = true } = options;
  const errors = validateAgainstSchema(response, ASSESSMENT_SCHEMA);

  if (errors.length > 0 && logErrors) {
    logger.error(
      'Assessment response validation failed',
      {
        errorCount: errors.length,
        errors: errors.slice(0, 10), // Log first 10 errors
        responseSize: JSON.stringify(response).length,
      }
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

module.exports = {
  ASSESSMENT_SCHEMA,
  validateAgainstSchema,
  validateAssessmentResponse,
};
