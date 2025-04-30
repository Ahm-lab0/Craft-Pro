
import { initializeApp, getApps, getApp, type FirebaseOptions } from "firebase/app";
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

// Use FirebaseOptions type for stricter config definition
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, // API Key is crucial
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  // Correctly reference environment variables directly
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID // Optional
};

// --- START DEBUG LOGGING ---
// Log the actual config values being used to help diagnose issues.
// Check BOTH the terminal (server-side) and browser console (client-side).
console.log("[Firebase Config] Using API Key:", firebaseConfig.apiKey ? '****** (Loaded)' : 'MISSING/INVALID!');
console.log("[Firebase Config] Using Auth Domain:", firebaseConfig.authDomain || 'MISSING/INVALID!');
console.log("[Firebase Config] Using Project ID:", firebaseConfig.projectId || 'MISSING/INVALID!');
console.log("[Firebase Config] Using Storage Bucket:", firebaseConfig.storageBucket || 'MISSING/INVALID!');
console.log("[Firebase Config] Using Messaging Sender ID:", firebaseConfig.messagingSenderId || 'MISSING/INVALID! (Optional)');
console.log("[Firebase Config] Using App ID:", firebaseConfig.appId || 'MISSING/INVALID! (Optional)');
// Log the server-side Genkit key if needed (will only show in terminal)
// console.log("[Genkit Config] GOOGLE_GENAI_API_KEY (Server-side):", process.env.GOOGLE_GENAI_API_KEY ? "Loaded" : "MISSING or undefined");
// --- END DEBUG LOGGING ---

// Check if essential Firebase config variables are present during initialization.
let firebaseInitializationError = false;
const missingVars: string[] = [];
// API Key is the most critical for the (auth/api-key-not-valid) error
if (!firebaseConfig.apiKey) missingVars.push("NEXT_PUBLIC_FIREBASE_API_KEY");
if (!firebaseConfig.authDomain) missingVars.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
if (!firebaseConfig.projectId) missingVars.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
// Add checks for other variables if they are strictly required by your app
// if (!firebaseConfig.storageBucket) missingVars.push("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET");
// if (!firebaseConfig.messagingSenderId) missingVars.push("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID");
// if (!firebaseConfig.appId) missingVars.push("NEXT_PUBLIC_FIREBASE_APP_ID");

if (missingVars.length > 0) {
    firebaseInitializationError = true;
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
let app: ReturnType<typeof initializeApp> | undefined;
try {
    if (!firebaseInitializationError) {
        // Use getApp() if already initialized to prevent errors during Next.js hot-reloading
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        console.log("Firebase App Initialized Successfully.");
    } else {
        app = undefined;
        console.warn("Firebase App Initialization SKIPPED due to missing/invalid configuration.");
    }
} catch (error: any) {
    firebaseInitializationError = true;
    app = undefined;
    console.error(`
    ================================================================================
    | FIREBASE INITIALIZATION FAILED                                               |
    ================================================================================
    | PROBLEM: The Firebase SDK failed to initialize.                              |
    |          This usually happens if the config values in '.env.local' are       |
    |          present but have an invalid format or are incorrect.                |
    |          **Most likely culprit is an invalid 'apiKey'.**                      |
    |                                                                              |
    | ACTION REQUIRED:                                                             |
    | 1. **Verify NEXT_PUBLIC_FIREBASE_API_KEY** in your '.env.local' file.        |
    |    It should look like 'AIzaSy...' and match your Firebase config exactly.   |
    | 2. Double-check other config values in '.env.local' against your Firebase    |
    |    project settings (Web app config). Ensure no extra chars/spaces.          |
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
      functions = getFunctions(app);
      console.log("Firebase Auth, Firestore, and Functions services obtained.");
    } catch (error: any) {
      firebaseInitializationError = true;
      console.error("Firebase Service Initialization Failed! Error:", error.message || error);
      auth = undefined;
      db = undefined;
      functions = undefined;
    }
} else {
    auth = undefined;
    db = undefined;
    functions = undefined;
    if (!firebaseInitializationError) {
        console.warn("Firebase app was not initialized or failed. Services (Auth, Firestore, Functions) will be unavailable.");
    }
}

// Export potentially undefined services. Components using them MUST check for their existence.
export { app, auth, db, functions };
