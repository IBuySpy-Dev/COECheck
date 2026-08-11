/**
 * AI Assessment Generation routes
 * 
 * POST /generate-assessment — create an assessment schema from a natural-language prompt
 * Supports both new-style prompts and legacy `/generate` endpoint
 */

const express = require('express');
const router = express.Router();
const { logger, withReq } = require('../utility/logger');
const { generateAssessment } = require('../utility/ai-assessment-generator');
const { consumeMeterMiddleware } = require('../middleware/require-meter');

// ── POST /generate-assessment ───────────────────────────────────────────────
// New endpoint matching task specification
// Input: { assessmentType, context, customPrompt }
// Output: { schema, metadata, generatedAt }

router.post('/generate-assessment', consumeMeterMiddleware('meter.ai.calls.day', { capabilityId: 'ai.assistant' }), async (req, res) => {
  try {
    const { assessmentType, context, customPrompt } = req.body;
    const startTime = Date.now();

    // Validate required fields
    if (!customPrompt || typeof customPrompt !== 'string' || customPrompt.trim().length === 0) {
      logger.warn('AI generate-assessment: missing or empty customPrompt', withReq(req));
      return res.status(400).json({ 
        error: 'customPrompt is required and must be a non-empty string' 
      });
    }

    if (customPrompt.trim().length < 10) {
      logger.warn('AI generate-assessment: prompt too short', withReq(req, { 
        length: customPrompt.trim().length 
      }));
      return res.status(400).json({ 
        error: 'customPrompt must be at least 10 characters long' 
      });
    }

    if (customPrompt.length > 5000) {
      logger.warn('AI generate-assessment: prompt too long', withReq(req, { 
        length: customPrompt.length 
      }));
      return res.status(400).json({ 
        error: 'customPrompt must not exceed 5000 characters' 
      });
    }

    // Validate optional assessmentType
    if (assessmentType && typeof assessmentType !== 'string') {
      return res.status(400).json({ 
        error: 'assessmentType must be a string if provided' 
      });
    }

    // Validate optional context
    if (context && typeof context !== 'object') {
      return res.status(400).json({ 
        error: 'context must be an object if provided' 
      });
    }

    logger.info('AI generate-assessment: starting generation', withReq(req, {
      assessmentType: assessmentType || 'unspecified',
      promptLength: customPrompt.trim().length,
      hasContext: !!context,
    }));

    const result = await generateAssessment(customPrompt.trim(), {});

    const generatedAt = new Date().toISOString();
    const metadata = {
      assessmentType: assessmentType || result.theme || 'custom',
      context: context || null,
      generatedAt,
      processingTimeMs: Date.now() - startTime,
    };

    const response = {
      schema: result.assessment || result,
      metadata,
      generatedAt,
    };

    logger.info('AI generate-assessment: generation complete', withReq(req, {
      theme: result.theme,
      sections: (result.assessment?.sections || result.sections)?.length,
      generationTime: metadata.processingTimeMs,
    }));

    return res.status(200).json(response);
  } catch (err) {
    logger.error('AI generate-assessment: unexpected error', withReq(req, {
      error: err.message,
      stack: err.stack,
    }));
    return res.status(500).json({ 
      error: 'Failed to generate assessment schema',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// ── POST /generate ──────────────────────────────────────────────────────
// Legacy endpoint for backward compatibility

router.post('/generate', consumeMeterMiddleware('meter.ai.calls.day', { capabilityId: 'ai.assistant' }), async (req, res) => {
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
