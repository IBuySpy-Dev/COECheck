/**
 * AI Assessment Generation routes
 * POST /generate — create an assessment type from a natural-language prompt
 */

const express = require('express');
const router = express.Router();
const { logger, withReq } = require('../utility/logger');
const { generateAssessment } = require('../utility/ai-assessment-generator');

// ── Middleware: require author or admin ──────────────────────────────────────

function requireAuthorOrAdmin(req, res, next) {
  if (process.env.NODE_ENV === 'development') return next();
  const roles = req.user?.roles || [];
  const allowed = ['Platform.Admin', 'Assessment.Admin', 'Assessment.Author'];
  if (!roles.some(r => allowed.includes(r))) {
    logger.warn('AI generate: access denied', withReq(req, { roles }));
    return res.status(403).json({ error: 'Author or Admin role required' });
  }
  next();
}

router.use(requireAuthorOrAdmin);

// ── POST /generate ──────────────────────────────────────────────────────────

router.post('/generate', async (req, res) => {
  try {
    const { prompt, options = {} } = req.body;

    // Validate prompt
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      logger.warn('AI generate: missing or empty prompt', withReq(req));
      return res.status(400).json({ error: 'A non-empty prompt string is required' });
    }

    if (prompt.trim().length < 10) {
      logger.warn('AI generate: prompt too short', withReq(req, { length: prompt.trim().length }));
      return res.status(400).json({ error: 'Prompt must be at least 10 characters long' });
    }

    if (prompt.length > 5000) {
      logger.warn('AI generate: prompt too long', withReq(req, { length: prompt.length }));
      return res.status(400).json({ error: 'Prompt must not exceed 5000 characters' });
    }

    // Validate options
    const validatedOptions = {};
    if (options.sectionCount !== undefined) {
      const sc = Number(options.sectionCount);
      if (isNaN(sc) || sc < 2 || sc > 8) {
        return res.status(400).json({ error: 'sectionCount must be between 2 and 8' });
      }
      validatedOptions.sectionCount = sc;
    }
    if (options.questionsPerSection !== undefined) {
      const qps = Number(options.questionsPerSection);
      if (isNaN(qps) || qps < 2 || qps > 6) {
        return res.status(400).json({ error: 'questionsPerSection must be between 2 and 6' });
      }
      validatedOptions.questionsPerSection = qps;
    }
    if (options.rubricLevels !== undefined) {
      const rl = Number(options.rubricLevels);
      if (isNaN(rl) || rl < 3 || rl > 5) {
        return res.status(400).json({ error: 'rubricLevels must be between 3 and 5' });
      }
      validatedOptions.rubricLevels = rl;
    }

    logger.info('AI generate: starting generation', withReq(req, {
      promptLength: prompt.trim().length,
      options: validatedOptions,
    }));

    const result = await generateAssessment(prompt.trim(), validatedOptions);

    logger.info('AI generate: generation complete', withReq(req, {
      theme: result.theme,
      sections: result.assessment.sections.length,
      generationTime: result.generationTime,
    }));

    return res.status(200).json(result);
  } catch (err) {
    logger.error('AI generate: unexpected error', withReq(req, {
      error: err.message,
      stack: err.stack,
    }));
    return res.status(500).json({ error: 'Failed to generate assessment' });
  }
});

module.exports = router;
