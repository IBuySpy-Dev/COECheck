const path = require('path');

module.exports = {
  testEnvironment: 'jsdom',
  roots: [path.resolve(__dirname, '..', 'tests')],
  modulePaths: [path.resolve(__dirname, 'node_modules')],
  testMatch: ['**/__tests__/**/*.test.js', '**/?(*.)+(spec|test).js'],
  setupFilesAfterEnv: [path.resolve(__dirname, '..', 'tests', 'config', 'setup.js')],
  testPathIgnorePatterns: [
    path.resolve(__dirname, '..', 'tests', 'ui'),
    path.resolve(__dirname, '..', 'tests', 'config'),
    path.resolve(__dirname, '..', 'tests', 'load'),
    path.resolve(__dirname, '..', 'tests', 'e2e'),
  ],
  collectCoverage: false,
  coverageDirectory: path.resolve(__dirname, '..', 'test-results', 'backend-coverage'),
  coverageReporters: ['text', 'text-summary', 'lcov'],
};
