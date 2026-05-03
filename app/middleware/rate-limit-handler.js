/**
 * Rate Limit Handler Middleware
 *
 * Handles HTTP 429 (Too Many Requests) responses from rate-limited services
 * with exponential backoff and user-friendly error messages.
 *
 * When a service returns 429:
 * 1. Extract Retry-After header or use exponential backoff (1s, 2s, 4s, 8s max)
 * 2. Log the rate limit event with backoff delay
 * 3. Return a 429 response with retry guidance to the client
 * 4. Client can implement client-side retry logic based on Retry-After header
 */

const { logger, withReq } = require('../utility/logger');

/**
 * Creates a rate-limit handler that wraps an async operation with
 * exponential backoff retry logic.
 *
 * @param {Function} operation - Async function that may throw or return a response
 * @param {Object} options - Configuration options
 * @param {number} options.maxRetries - Max retry attempts (default: 3)
 * @param {number} options.initialDelayMs - Initial backoff delay in ms (default: 1000)
 * @param {number} options.maxDelayMs - Max backoff delay in ms (default: 8000)
 * @param {Object} options.req - Express request object for logging context
 * @returns {Promise} Result of the operation or 429 response
 */
async function withRateLimitRetry(operation, options = {}) {
  const {
    maxRetries = 3,
    initialDelayMs = 1000,
    maxDelayMs = 8000,
    req,
  } = options;

  let lastError;
  let attempt = 0;

  for (attempt = 0; attempt < maxRetries; attempt++) {
    try {
      // Attempt the operation
      const result = await operation();

      // If successful, return immediately
      return result;
    } catch (err) {
      lastError = err;

      // Check if it's a rate-limit error (429)
      const statusCode = err.status || err.statusCode;
      if (statusCode !== 429) {
        // Not a rate-limit error, throw immediately
        throw err;
      }

      // It's a 429 rate-limit error
      if (attempt < maxRetries - 1) {
        // Calculate backoff delay with exponential strategy: 2^n * initialDelayMs
        const delayMs = Math.min(
          initialDelayMs * Math.pow(2, attempt),
          maxDelayMs
        );

        logger.warn(
          'Rate limit encountered, retrying with exponential backoff',
          withReq(req, {
            attempt: attempt + 1,
            maxRetries,
            delayMs,
            statusCode,
          })
        );

        // Wait before retrying
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      } else {
        // Out of retries, will handle below
        logger.warn(
          'Rate limit: max retries exceeded',
          withReq(req, {
            maxRetries,
            statusCode,
          })
        );
      }
    }
  }

  // All retries exhausted, throw the rate-limit error
  if (lastError && lastError.status === 429) {
    const err = new Error('Service rate limit exceeded. Please try again in a few moments.');
    err.status = 429;
    err.retryAfterMs = initialDelayMs * Math.pow(2, maxRetries - 1);
    throw err;
  }

  throw lastError;
}

/**
 * Express middleware to catch 429 errors and return a user-friendly response.
 * Should be used in error handling middleware after route handlers.
 */
function rateLimitErrorHandler(err, req, res, next) {
  if (err.status === 429 || err.statusCode === 429) {
    logger.warn(
      'Returning 429 rate limit response to client',
      withReq(req, {
        message: err.message,
        retryAfterMs: err.retryAfterMs || 5000,
      })
    );

    const retryAfterMs = err.retryAfterMs || 5000;
    const retryAfterSec = Math.ceil(retryAfterMs / 1000);

    return res.status(429).set('Retry-After', retryAfterSec).json({
      error: 'Service temporarily unavailable due to rate limiting',
      message: 'Please retry after a brief delay',
      retryAfterSeconds: retryAfterSec,
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined,
    });
  }

  // Not a rate-limit error, pass to next handler
  next(err);
}

module.exports = {
  withRateLimitRetry,
  rateLimitErrorHandler,
};
