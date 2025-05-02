// lib/firebase/server.ts
// For server-side Firebase Admin SDK operations (e.g., setting custom claims, verifying tokens in API routes)

import * as admin from 'firebase-admin';

// --- Environment Variable Loading ---
// IMPORTANT: These variables are loaded SERVER-SIDE ONLY. Do NOT prefix with NEXT_PUBLIC_.
// They should be set in your hosting environment (Vercel, Netlify, etc.) or in .env.local for local dev.

// Option 1: Service Account JSON stringified (Recommended for Vercel/Netlify)
// Set FIREBASE_SERVICE_ACCOUNT in your environment variables with the full JSON content.
const serviceAccountJsonString = process.env.FIREBASE_SERVICE_ACCOUNT;

// Option 2: Path to Service Account file (Good for local dev, ensure file is in .gitignore)
// Set GOOGLE_APPLICATION_CREDENTIALS environment variable to the path of your service account key file.
const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

let initialized = false;

/**
 * Initializes and returns the Firebase Admin app instance.
 * Ensures initialization happens only once (singleton pattern).
 * Reads credentials from environment variables.
 *
 * @returns {admin.app.App} The initialized Firebase Admin app instance.
 * @throws {Error} If initialization fails or credentials are not configured correctly.
 */
export function getFirebaseAdminApp(): admin.app.App {
  if (initialized && admin.apps.length > 0 && admin.apps[0]) {
    return admin.apps[0]; // Return existing initialized app
  }

  try {
    let credential;
    if (serviceAccountJsonString) {
      console.log("Initializing Firebase Admin SDK with FIREBASE_SERVICE_ACCOUNT env var.");
      try {
           credential = admin.credential.cert(JSON.parse(serviceAccountJsonString));
      } catch (e: any) {
           console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT JSON string. Ensure it's valid JSON.", e.message);
           throw new Error("Invalid FIREBASE_SERVICE_ACCOUNT JSON.");
      }
    } else if (serviceAccountPath) {
      console.log("Initializing Firebase Admin SDK with GOOGLE_APPLICATION_CREDENTIALS path:", serviceAccountPath);
      // The Admin SDK automatically picks up GOOGLE_APPLICATION_CREDENTIALS if set
      credential = admin.credential.applicationDefault();
    } else {
      console.error("Firebase Admin SDK Error: Credentials not configured.");
      console.error("Please set either FIREBASE_SERVICE_ACCOUNT (JSON string) or GOOGLE_APPLICATION_CREDENTIALS (file path) environment variable.");
      throw new Error("Firebase Admin credentials not found. Server-side operations will fail.");
    }

    // Ensure storageBucket is provided if Storage operations are needed
    const storageBucketEnv = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    if (!storageBucketEnv) {
        console.warn("WARNING: NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET environment variable is not set. Firebase Admin Storage operations (like signature uploads) may fail.");
    }

    // Initialize the Firebase Admin app
    const adminApp = admin.initializeApp({
      credential,
      // Optional: Specify databaseURL if needed for Realtime Database interactions
      // databaseURL: `https://${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.firebaseio.com`,
      // **Required for Storage operations**
      storageBucket: storageBucketEnv ? `${storageBucketEnv}` : undefined,
       projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, // Good practice to include projectId
    });

    initialized = true;
    console.log("Firebase Admin SDK initialized successfully.");
    return adminApp;

  } catch (error: any) {
    console.error("Firebase Admin SDK Initialization Error:", error);
    // Provide more specific feedback if possible
    if (error.code === 'app/duplicate-app') {
         console.warn("Firebase Admin SDK already initialized.");
         // Attempt to return the existing default app if duplication occurs unexpectedly
         if (admin.apps.length > 0 && admin.apps[0]) {
             initialized = true; // Mark as initialized
             return admin.apps[0];
         }
    }
    throw new Error(`Firebase Admin SDK failed to initialize: ${error.message}`);
  }
}

// Export the function to get the admin instance
export const auth = () => getFirebaseAdminApp().auth();
export const db = () => getFirebaseAdminApp().firestore();


// --- Example of getting Admin Auth service ---
// import { getAuth as getAdminAuth } from 'firebase-admin/auth';
//
// try {
//   const adminApp = getFirebaseAdminApp();
//   const adminAuth = getAdminAuth(adminApp);
//   // Use adminAuth for server-side operations like verifying tokens, setting claims, etc.
// } catch (error) {
//   console.error("Failed to get Firebase Admin Auth service:", error);
// }
