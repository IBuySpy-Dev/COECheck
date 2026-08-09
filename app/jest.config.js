const path = require('path');

module.exports = {
  testEnvironment: 'jsdom',
  roots: [path.resolve(__dirname, '..', 'tests')],
  modulePaths: [path.resolve(__dirname, 'node_modules')],
  testMatch: ['**/__tests__/**/*.test.js', '**/?(*.)+(spec|test).js'],
  setupFilesAfterEnv: [path.resolve(__dirname, '..', 'tests', 'config', 'setup.js')],
  testPathIgnorePatterns: [
    '/tests/ui/',
    '/tests/config/',
    '/tests/load/',
    '/tests/e2e/',
  ],
  collectCoverage: false,
  coverageDirectory: path.resolve(__dirname, '..', 'test-results', 'backend-coverage'),
  coverageReporters: ['text', 'text-summary', 'lcov'],
};
