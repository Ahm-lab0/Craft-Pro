// jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testTimeout: 30000, // Global timeout buffer
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // Load environment variables from .env.test for local testing
  setupFiles: ['dotenv/config'],
  // Define test match pattern to separate unit/integration from perf tests
  // testMatch: ["**/__tests__/**/*.test.[jt]s?(x)"], // Keep existing for unit tests
  // Add specific pattern for performance tests if running separately:
  // testMatch: ['**/*.perf.test.ts'], // This is handled by the npm script now
  // Configure JUnit reporter for CI
  reporters: [
    'default', // Keep default console reporter
    ['jest-junit', { outputDirectory: '.', outputName: 'junit.xml' }] // Configure jest-junit
  ]
};
