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
  collectCoverageFrom: [
    'public/app/**/*.js',
    '!public/app/**/*.min.js',
    '!public/lib/**/*.js'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  globals: {
    'angular': {},
    'jQuery': {},
    '$': {},
    '_': {},
    'moment': {}
  }
};
