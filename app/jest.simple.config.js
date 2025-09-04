module.exports = {
  testEnvironment: 'jsdom',
  testMatch: [
    '<rootDir>/../tests/unit/**/*.test.js'
  ],
  testPathIgnorePatterns: [
    '<rootDir>/../tests/ui/',
    '<rootDir>/../tests/config/'
  ],
  collectCoverageFrom: [
    'public/app/**/*.js',
    '!public/app/**/*.min.js',
    '!public/lib/**/*.js'
  ],
  coverageDirectory: '../.temp/artifacts/coverage',
  verbose: true,
  forceExit: true,
  testTimeout: 10000
};
