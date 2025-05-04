// tests/setup.ts
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.test specifically for tests
dotenv.config({
  path: path.resolve(process.cwd(), '.env.test'), // Use process.cwd() for consistent path resolution
});

console.log('Jest global setup: Loaded environment variables from .env.test');

// You can add other global setup logic here if needed, e.g.,
// - Setting up a mock database
// - Initializing global mocks
// - Seeding test data

// Example: Mocking a global function (if necessary)
// global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve({}) }));

export default async () => {
  // Async setup tasks can go here
  console.log('Executing Jest global setup...');
};
