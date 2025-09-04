module.exports = {
  testEnvironment: 'jsdom',
  testMatch: [
    'tests/unit/**/*.test.js',
    'tests/integration/**/*.test.js'
  ],
  setupFilesAfterEnv: ['<rootDir>/tests/config/setup.js'],
  collectCoverageFrom: [
    'app/public/app/**/*.js',
    '!app/public/app/**/*.min.js',
    '!app/public/lib/**/*.js'
  ],
  coverageDirectory: '.temp/artifacts/coverage',
  testPathIgnorePatterns: [
    'tests/ui/',
    'tests/config/'
  ],
  verbose: true,
  forceExit: true,
  testTimeout: 10000
};
