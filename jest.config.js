// jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Add or modify testTimeout
  testTimeout: 30000, // Set timeout to 30 seconds (or higher if needed)
   moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1', // Add path mapping if not already present
  },
};
