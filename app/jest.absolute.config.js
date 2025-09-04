const path = require('path');

module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: [path.join(__dirname, '..', 'tests', 'config', 'setup.js')],
  testMatch: [
    path.join(__dirname, '..', 'tests', 'unit', '**', '*.test.js'),
    path.join(__dirname, '..', 'tests', 'integration', '**', '*.test.js')
  ],
  testPathIgnorePatterns: [
    path.join(__dirname, '..', 'tests', 'ui'),
    path.join(__dirname, '..', 'tests', 'config', 'setup.js')
  ],
  collectCoverageFrom: [
    'public/app/**/*.js',
    '!public/app/**/*.min.js',
    '!public/lib/**/*.js'
  ],
  coverageDirectory: path.join(__dirname, '..', '.temp', 'artifacts', 'coverage'),
  coverageReporters: ['text', 'lcov', 'html'],
  globals: {
    'angular': {},
    'jQuery': {},
    '$': {},
    '_': {},
    'moment': {}
  },
  forceExit: true,
  testTimeout: 10000
};
