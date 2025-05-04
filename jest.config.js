module.exports = {
  testTimeout: 30000, // Global timeout buffer
  testEnvironment: 'node',
  setupFiles: ['dotenv/config'], // Load .env files (e.g., .env.test)
  // Specify the pattern for performance tests if needed, or rely on npm script
  testMatch: ['**\\\\*.perf.test.ts'], // Use double backslashes for Windows compatibility
  reporters: [
    'default', // Keep default console reporter
    ['jest-junit', { outputDirectory: '.', outputName: 'junit.xml' }] // Configure jest-junit
  ],
   moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1', // Added to handle module aliases like @/
  },
  transform: {
    '^.+\\.tsx?$': 'ts-jest', // Added to handle TypeScript files
  },
   preset: 'ts-jest', // Ensure ts-jest preset is used
};
