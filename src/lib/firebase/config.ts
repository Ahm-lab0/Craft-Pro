
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

// --- IMPORTANT ---
// Firebase configuration is loaded from environment variables.
// For variables to be accessible in the browser (client-side), Next.js requires
// them to be prefixed with `NEXT_PUBLIC_`. Variables WITHOUT this prefix
// are only available on the server-side during build or SSR/Server Components.
//
// These variables MUST be defined in a `.env.local` file in the project root.
// **Crucially, after creating or modifying `.env.local`, you MUST restart
// your Next.js development server ('npm run dev' or similar).** Hot-reloading
// is NOT enough for environment variable changes.
//
// If you encounter `FirebaseError: Firebase: Error (auth/api-key-not-valid...)`,
// it almost certainly means these variables are missing, incorrect, the
// `NEXT_PUBLIC_` prefix is missing, or the development server was not restarted.
// ---

console.log("--- Firebase Config Loading ---"); // Log when this module is evaluated

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID // Optional
};

// --- START DEBUG LOGGING ---
// Temporarily uncomment these logs to verify environment variable loading.
// Check BOTH the terminal (server-side) and browser console (client-side).
// Remember to remove or comment these out after debugging!
/*
console.log("[DEBUG] NEXT_PUBLIC_FIREBASE_API_KEY:", process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? "Loaded" : "MISSING or undefined");
console.log("[DEBUG] NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:", process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ? "Loaded" : "MISSING or undefined");
console.log("[DEBUG] NEXT_PUBLIC_FIREBASE_PROJECT_ID:", process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ? "Loaded" : "MISSING or undefined");
console.log("[DEBUG] GOOGLE_GENAI_API_KEY (Server-side):", process.env.GOOGLE_GENAI_API_KEY ? "Loaded" : "MISSING or undefined (Expected on server)");
*/
// --- END DEBUG LOGGING ---

// Check if essential Firebase config variables are present during initialization.
// This is the most likely cause of 'auth/api-key-not-valid'.
let firebaseInitializationError = false;
const missingVars: string[] = [];
if (!firebaseConfig.apiKey) missingVars.push("NEXT_PUBLIC_FIREBASE_API_KEY");
if (!firebaseConfig.authDomain) missingVars.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
if (!firebaseConfig.projectId) missingVars.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");

if (missingVars.length > 0) {
    firebaseInitializationError = true;
    // This warning is logged on the server during build/startup and potentially in the browser console.
    console.error(`
    ================================================================================
    | CRITICAL FIREBASE CONFIGURATION ERROR                                        |
    ================================================================================
    | PROBLEM: Missing or invalid Firebase environment variables in '.env.local'.  |
    |          This is the *most common cause* of Firebase auth errors,            |
    |          especially "(auth/api-key-not-valid)".                             |
    |                                                                              |
    | MISSING VARIABLES:                                                           |
${missingVars.map(v => `    |    - ${v}`).join('\n')}
    |                                                                              |
    | ACTION REQUIRED:                                                             |
    | 1. Ensure you have a file named exactly '.env.local' in the project root.    |
    | 2. Verify the missing variables listed above are correctly set in the file.  |
    | 3. IMPORTANT: ALL variables used client-side MUST start with 'NEXT_PUBLIC_'. |
    | 4. Double-check the values are copied EXACTLY from your Firebase project     |
    |    settings (Go to Project settings > General > Your apps > Web app config). |
    | 5. CRUCIAL: After creating or modifying '.env.local', YOU MUST              |
    |    **RESTART** your development server (stop 'npm run dev' and run again).   |
    |                                                                              |
    | See the project README.md ("Set Up Firebase Environment Variables")          |
    | for detailed setup instructions.                                             |
    ================================================================================
    `);
}


// Initialize Firebase
// Use getApp() if already initialized to prevent errors during Next.js hot-reloading
let app;
try {
    // Only attempt initialization if essential vars are present
    if (!firebaseInitializationError) {
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        console.log("Firebase App Initialized Successfully."); // Log success
    } else {
        app = undefined; // Explicitly set to undefined if config is missing
        console.warn("Firebase App Initialization SKIPPED due to missing configuration.");
    }
} catch (error: any) {
    // Catch initialization errors specifically (e.g., invalid config format)
    firebaseInitializationError = true;
    app = undefined; // Ensure app is undefined if init fails
    console.error(`
    ================================================================================
    | FIREBASE INITIALIZATION FAILED                                               |
    ================================================================================
    | PROBLEM: The Firebase SDK failed to initialize.                              |
    |          This usually happens if the config values in '.env.local' are       |
    |          present but have an invalid format or are incorrect.                |
    |                                                                              |
    | ACTION REQUIRED:                                                             |
    | 1. Double-check the values in your '.env.local' file against your           |
    |    Firebase project settings (Web app config). Ensure no extra chars/spaces. |
    | 2. Make sure the format is correct (e.g., 'projectId: "your-id"').          |
    | 3. **RESTART** your development server after any changes.                    |
    |                                                                              |
    | Underlying Error: ${error.message || error}                                  |
    ================================================================================
    `);
}

// Initialize services only if the app was successfully initialized
let auth: ReturnType<typeof getAuth> | undefined;
let db: ReturnType<typeof getFirestore> | undefined;
let functions: ReturnType<typeof getFunctions> | undefined;

if (app && !firebaseInitializationError) {
    try {
      auth = getAuth(app);
      db = getFirestore(app);
      functions = getFunctions(app); // Initialize Functions
      console.log("Firebase Auth, Firestore, and Functions services obtained.");
    } catch (error: any) {
      // Catch errors during service initialization (less likely if app init succeeded)
      firebaseInitializationError = true; // Mark as error state
      console.error("Firebase Service Initialization Failed! Error:", error.message || error);
      // Clear the potentially partially initialized variables
      auth = undefined;
      db = undefined;
      functions = undefined;
    }
} else {
    // Ensure variables are undefined if the initial check failed or app init failed
    auth = undefined;
    db = undefined;
    functions = undefined;
    if (!firebaseInitializationError) { // Log only if the initial error wasn't already logged
        console.warn("Firebase app was not initialized. Services (Auth, Firestore, Functions) will be unavailable.");
    }
}

// Export potentially undefined services. Components using them MUST check for their existence.
export { app, auth, db, functions };
