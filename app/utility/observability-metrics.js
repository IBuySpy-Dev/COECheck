/**
 * Observability Metrics Recording
 *
 * Records key performance indicators (token usage, latency, cost) for AI operations
 * and logs them to structured logging for Application Insights ingestion.
 */

const { logger } = require('./logger');

/**
 * Record token usage for an AI model invocation.
 * Logs metrics for monitoring and billing purposes.
 *
 * @param {string} modelName - Model identifier (e.g., 'gpt-4o', 'gpt-4-turbo')
 * @param {number} inputTokens - Number of input tokens consumed
 * @param {number} outputTokens - Number of output tokens generated
 * @param {string} deploymentName - Azure deployment name
 */
function recordTokenUsage(modelName, inputTokens, outputTokens, deploymentName) {
  if (!modelName || typeof inputTokens !== 'number' || typeof outputTokens !== 'number') {
    logger.warn('Invalid token usage recording parameters', {
      modelName,
      inputTokens,
      outputTokens,
    });
    return;
  }

  const totalTokens = inputTokens + outputTokens;

  logger.info('Token usage recorded', {
    metric: 'token_usage',
    modelName,
    deploymentName,
    inputTokens,
    outputTokens,
    totalTokens,
    timestamp: new Date().toISOString(),
    customDimensions: {
      modelName,
      deploymentName,
    },
    customMetrics: {
      inputTokens,
      outputTokens,
      totalTokens,
    },
  });
}

/**
 * Record latency for an operation.
 * Logs timing metrics for performance monitoring.
 *
 * @param {string} operationName - Name of the operation (e.g., 'generateWithAI', 'assessment-validation')
 * @param {number} durationMs - Duration in milliseconds
 * @param {number} statusCode - HTTP status code or operation status (200 for success, 5xx for errors)
 */
function recordLatency(operationName, durationMs, statusCode = 200) {
  if (!operationName || typeof durationMs !== 'number') {
    logger.warn('Invalid latency recording parameters', {
      operationName,
      durationMs,
      statusCode,
    });
    return;
  }

  const isSuccess = statusCode >= 200 && statusCode < 300;
  const logLevel = isSuccess ? 'info' : 'warn';

  logger[logLevel]('Operation latency recorded', {
    metric: 'operation_latency',
    operationName,
    durationMs,
    statusCode,
    isSuccess,
    timestamp: new Date().toISOString(),
    customDimensions: {
      operationName,
      statusCode,
    },
    customMetrics: {
      durationMs,
    },
  });

  // Alert on excessive latency (>5s)
  if (durationMs > 5000) {
    logger.warn('High latency detected', {
      operationName,
      durationMs,
      threshold: 5000,
    });
  }
}

/**
 * Record cost estimate for an AI operation.
 * Logs cost metrics for budgeting and optimization analysis.
 *
 * @param {string} modelName - Model identifier
 * @param {number} tokenCount - Total tokens consumed
 * @param {number} pricePerMToken - Price per million tokens (as decimal, e.g., 0.000003 = $0.003 per 1K)
 */
function recordCost(modelName, tokenCount, pricePerMToken) {
  if (!modelName || typeof tokenCount !== 'number' || typeof pricePerMToken !== 'number') {
    logger.warn('Invalid cost recording parameters', {
      modelName,
      tokenCount,
      pricePerMToken,
    });
    return;
  }

  // Convert price per million tokens to estimated cost
  const estimatedCost = (tokenCount * pricePerMToken) / 1000000;

  logger.info('Cost recorded', {
    metric: 'operation_cost',
    modelName,
    tokenCount,
    pricePerMToken,
    estimatedCost: parseFloat(estimatedCost.toFixed(6)),
    timestamp: new Date().toISOString(),
    customDimensions: {
      modelName,
    },
    customMetrics: {
      tokenCount,
      estimatedCostUSD: estimatedCost,
    },
  });
}

/**
 * Record a complete AI operation with all metrics.
 * Convenience function for recording token usage, latency, and cost in one call.
 *
 * @param {Object} data - Metrics data
 * @param {string} data.operationName - Name of the operation
 * @param {string} data.modelName - Model identifier
 * @param {number} data.inputTokens - Input tokens
 * @param {number} data.outputTokens - Output tokens
 * @param {number} data.durationMs - Duration in milliseconds
 * @param {number} data.statusCode - Status code
 * @param {string} data.deploymentName - Deployment name (optional)
 */
function recordOperation(data) {
  const {
    operationName,
    modelName,
    inputTokens,
    outputTokens,
    durationMs,
    statusCode = 200,
    deploymentName,
  } = data;

  if (!operationName || !modelName) {
    logger.warn('Invalid operation recording parameters', data);
    return;
  }

  recordTokenUsage(modelName, inputTokens || 0, outputTokens || 0, deploymentName || modelName);
  recordLatency(operationName, durationMs || 0, statusCode);

  const totalTokens = (inputTokens || 0) + (outputTokens || 0);
  if (totalTokens > 0) {
    // Estimate cost based on typical GPT-4 pricing (~$0.003 per 1K input, ~$0.006 per 1K output)
    const inputCost = (inputTokens || 0) * 0.000003;
    const outputCost = (outputTokens || 0) * 0.000006;
    recordCost(modelName, totalTokens, (inputCost + outputCost) / totalTokens);
  }
}

module.exports = {
  recordTokenUsage,
  recordLatency,
  recordCost,
  recordOperation,
};
