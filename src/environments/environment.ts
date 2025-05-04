// src/environments/environment.ts
// This file can be replaced during build by using fileReplacements in angular.json
// For production builds, create environment.prod.ts

export const environment = {
  production: false, // Set to false for development environment
  firebase: {
    // Add other Firebase config if needed
    emulators: {
      functions: {
        host: 'localhost',
        port: 5001
      },
      // Add other emulator configs if used (e.g., firestore, auth)
      // firestore: { host: 'localhost', port: 8080 },
      // auth: { host: 'localhost', port: 9099 },
    }
  }
};
