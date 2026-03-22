const path = require('path');

module.exports = {
  testEnvironment: 'jsdom',
  roots: [path.resolve(__dirname, '..', 'tests')],
  modulePaths: [path.resolve(__dirname, 'node_modules')],
  testMatch: ['**/__tests__/**/*.test.js', '**/?(*.)+(spec|test).js'],
  setupFilesAfterEnv: [path.resolve(__dirname, '..', 'tests', 'config', 'setup.js')],
  testPathIgnorePatterns: [
    path.resolve(__dirname, '..', 'tests', 'ui'),
    path.resolve(__dirname, '..', 'tests', 'config')
  ],
  collectCoverage: false,
  collectCoverageFrom: [
    'public/app/**/*.js',
    '!public/app/**/*.min.js',
    '!public/lib/**/*.js'
  ],
  coverageDirectory: path.resolve(__dirname, '..', 'test-results', 'backend-coverage'),
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: {
      statements: 60,
      branches: 50,
      functions: 60,
      lines: 60,
    },
  },
  globals: {
    'angular': {},
    'jQuery': {},
    '$': {},
    '_': {},
    'moment': {}
  }
};
