const { rateLimit } = require('express-rate-limit');

const isDevelopment = process.env.NODE_ENV === 'development';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDevelopment ? 1000 : 100,
  standardHeaders: 'draft-6',
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDevelopment ? 200 : 20,
  standardHeaders: 'draft-6',
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts, please try again later.',
  },
});

module.exports = { apiLimiter, authLimiter };