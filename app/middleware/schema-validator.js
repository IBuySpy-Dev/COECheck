/**
 * Schema Validation Middleware
 * Validates request bodies against predefined schemas
 * Returns 400 Bad Request with validation errors if invalid
 * 
 * Usage:
 *   router.post('/endpoint', validate(assessmentSchema), handler)
 */

const Joi = require('joi');
const { logger, withReq } = require('../utility/logger');

/**
 * Middleware factory: validates request body against schema
 * @param {Joi.Schema} schema - Joi schema to validate against
 * @returns {Function} Express middleware
 */
function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map(err => ({
        field: err.path.join('.'),
        message: err.message,
        type: err.type,
      }));

      logger.warn('Schema validation failed', withReq(req, { errors: details }));

      return res.status(400).json({
        error: 'Validation failed',
        details,
      });
    }

    // Replace request body with validated value (stripped of unknown fields)
    req.body = value;
    next();
  };
}

/**
 * Joi schemas for API endpoints
 */
const schemas = {
  // Assessment generation schema
  generateAssessment: Joi.object({
    assessmentType: Joi.string()
      .optional()
      .description('Type of assessment to generate'),
    context: Joi.object()
      .optional()
      .description('Context object for assessment generation'),
    customPrompt: Joi.string()
      .min(10)
      .max(5000)
      .required()
      .trim()
      .description('Custom prompt to guide generation'),
  }).required(),

  // Assessment submission schema
  submitAssessment: Joi.object({
    assessmentType: Joi.string()
      .required()
      .description('Type of assessment'),
    responses: Joi.array()
      .items(
        Joi.object({
          questionId: Joi.string().required(),
          answer: Joi.alternatives().try(Joi.string(), Joi.number(), Joi.boolean()).required(),
        })
      )
      .required()
      .description('Array of question responses'),
    metadata: Joi.object()
      .optional()
      .description('Optional metadata'),
  }).required(),

  // Group creation schema
  createGroup: Joi.object({
    name: Joi.string()
      .min(1)
      .max(255)
      .required()
      .description('Group name'),
    description: Joi.string()
      .max(1000)
      .optional()
      .description('Group description'),
    members: Joi.array()
      .items(Joi.string().email())
      .optional()
      .description('Array of member email addresses'),
  }).required(),

  // Admin config update schema
  updateAdminConfig: Joi.object({
    key: Joi.string()
      .required()
      .description('Configuration key'),
    value: Joi.alternatives()
      .try(Joi.string(), Joi.number(), Joi.boolean(), Joi.array(), Joi.object())
      .required()
      .description('Configuration value'),
  }).required(),
};

module.exports = {
  validate,
  schemas,
};
