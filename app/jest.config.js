const paths = require('./utility/paths');

module.exports = {
  testEnvironment: 'jsdom',
  roots: [paths.tests()],
  testMatch: ['**/__tests__/**/*.test.js', '**/?(*.)+(spec|test).js'],
  setupFilesAfterEnv: [paths.tests('config', 'setup.js')],
  testPathIgnorePatterns: [
    paths.tests('ui'),
    paths.tests('config')
  ],
  collectCoverageFrom: [
    'public/app/**/*.js',
    '!public/app/**/*.min.js',
    '!public/lib/**/*.js'
  ],
  coverageDirectory: paths.tempArtifacts('coverage'),
  coverageReporters: ['text', 'lcov', 'html'],
  globals: {
    'angular': {},
    'jQuery': {},
    '$': {},
    '_': {},
    'moment': {}
  }
};
