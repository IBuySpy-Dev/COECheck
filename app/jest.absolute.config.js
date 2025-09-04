const paths = require('./utility/paths');

module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: [paths.tests('config', 'setup.js')],
  testMatch: [
    paths.tests('unit', '**', '*.test.js'),
    paths.tests('integration', '**', '*.test.js')
  ],
  testPathIgnorePatterns: [
    paths.tests('ui'),
    paths.tests('config', 'setup.js')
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
  },
  forceExit: true,
  testTimeout: 10000
};
