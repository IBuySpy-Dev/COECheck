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
  // Fetch current user's assessments
  listMyAssessments: Joi.object({
    upn: Joi.string().email().optional(),
  }).required(),

  // Create assessment
  createAssessment: Joi.object({
    title: Joi.string().min(1).max(255).required(),
    category: Joi.string().max(100).optional(),
    assessmentTypeKey: Joi.string().max(100).optional(),
    assessmentType: Joi.string().max(100).optional(),
    author: Joi.object().optional(),
    sections: Joi.object().optional(),
    status: Joi.string().optional(),
    metadata: Joi.object().optional(),
    deleted: Joi.boolean().optional(),
    created: Joi.string().isoDate().optional(),
  }).required(),

  // Generic assessment update payload
  updateAssessment: Joi.object({
    title: Joi.string().min(1).max(255).optional(),
    category: Joi.string().max(100).optional(),
    assessmentTypeKey: Joi.string().max(100).optional(),
    assessmentType: Joi.string().max(100).optional(),
    status: Joi.string().optional(),
    sections: Joi.object().optional(),
    metadata: Joi.object().optional(),
    author: Joi.object().optional(),
    deleted: Joi.boolean().optional(),
    unlockedForEdit: Joi.boolean().optional(),
  }).min(1).required(),

  // Save/merge responses
  updateAssessmentResponses: Joi.object({
    sections: Joi.object().optional(),
    responses: Joi.object().optional(),
  })
    .or('sections', 'responses')
    .required(),

  // Group coordinator routes
  createAssessmentGroup: Joi.object({
    name: Joi.string().trim().min(1).max(255).required(),
    description: Joi.string().allow('').max(2000).optional(),
    assessmentTypeKey: Joi.string().trim().min(1).max(100).required(),
    dueDate: Joi.string().isoDate().allow(null).optional(),
  }).required(),

  updateAssessmentGroup: Joi.object({
    name: Joi.string().trim().min(1).max(255).optional(),
    description: Joi.string().allow('').max(2000).optional(),
    dueDate: Joi.string().isoDate().allow(null).optional(),
  }).min(1).required(),

  inviteAssessmentGroupMembers: Joi.object({
    emails: Joi.array().items(Joi.string().email()).min(1).required(),
  }).required(),

  // Admin config routes
  updateSystemConfig: Joi.object({
    display: Joi.object().optional(),
    features: Joi.object().optional(),
    assessment: Joi.object().optional(),
  }).min(1).required(),

  updateSystemConfigSection: Joi.object().min(1).required(),

  // Admin users routes
  updateAdminUserRole: Joi.object({
    role: Joi.string()
      .valid('Assessment.Admin', 'Assessment.Contributor', 'Assessment.Reader')
      .required(),
  }).required(),

  updateAdminUserStatus: Joi.object({
    status: Joi.string().valid('active', 'inactive').required(),
  }).required(),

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
