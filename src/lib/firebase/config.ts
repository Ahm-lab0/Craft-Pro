
import { initializeApp, getApps, getApp, type FirebaseOptions, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
// Import Firestore instance type and functions - REMOVED direct initialization here
import { getFirestore, initializeFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

// --- IMPORTANT ---
// Firebase configuration is loaded from environment variables.
// Ensure these variables are correctly set in your .env.local file for local development
// and in your hosting environment's secrets/variables for production.
// ---

console.log("--- Firebase Config Loading ---"); // Log when this module is evaluated

// Use FirebaseOptions type for stricter config definition
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID // Optional
};

// --- START DEBUG LOGGING ---
console.log("Loaded Firebase Config:");
console.log("  apiKey:", firebaseConfig.apiKey ? '***' : 'MISSING!'); // Hide key value
console.log("  authDomain:", firebaseConfig.authDomain);
console.log("  projectId:", firebaseConfig.projectId);
console.log("  storageBucket:", firebaseConfig.storageBucket);
console.log("  messagingSenderId:", firebaseConfig.messagingSenderId);
console.log("  appId:", firebaseConfig.appId);
// --- END DEBUG LOGGING ---

// Check if essential Firebase config variables are present during initialization.
let firebaseInitializationError = false;
const missingVars: string[] = [];

if (!firebaseConfig.apiKey) missingVars.push("NEXT_PUBLIC_FIREBASE_API_KEY");
if (!firebaseConfig.authDomain) missingVars.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
if (!firebaseConfig.projectId) missingVars.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
// Add checks for other *required* variables if necessary

if (missingVars.length > 0) {
    firebaseInitializationError = true;
    console.error("CRITICAL Firebase Config Error: The following environment variables are missing or invalid:");
    missingVars.forEach(v => console.error(`  - ${v}`));
    console.error("Please ensure they are correctly set in your .env.local file (for local dev) or environment variables (for production) and RESTART your server.");
    console.error("See the README.md > Set Up Environment Variables section for details.");
}

// Initialize Firebase App
let app: FirebaseApp | undefined;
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
    console.error(`Firebase Initialization Failed! Error: ${error.message || error}`);
    // Log the specific error code if available (helpful for API key issues)
    if (error.code) {
        console.error(`Firebase Error Code: ${error.code}`);
    }
    console.error("Double-check your Firebase config values in .env.local / environment variables and restart.");
}


// Initialize services only if the app was successfully initialized
let auth: ReturnType<typeof getAuth> | undefined;
let db: ReturnType<typeof getFirestore> | undefined; // Initialize as undefined
let functions: ReturnType<typeof getFunctions> | undefined;

// Store the promise for Firestore persistence initialization
let firestorePersistencePromise: Promise<void> | null = null;

if (app && !firebaseInitializationError) {
    try {
        auth = getAuth(app);
        functions = getFunctions(app); // Functions can be initialized synchronously
        // Get Firestore instance - Persistence is enabled separately
        db = getFirestore(app);

        // Enable offline persistence with specific error handling (if running in browser)
        if (typeof window !== 'undefined') {
            firestorePersistencePromise = enableIndexedDbPersistence(db)
                .then(() => {
                    console.log("Firestore offline persistence enabled successfully.");
                })
                .catch((err) => {
                    if (err.code === 'failed-precondition') {
                        // Multiple tabs open, persistence can only be enabled in one tab at a time.
                        console.warn("Firestore persistence failed: Multiple tabs open. Persistence might be enabled in another tab.");
                    } else if (err.code === 'unimplemented') {
                        // The current browser does not support all of the features required to enable persistence.
                        console.warn("Firestore persistence failed: Browser does not support offline persistence.");
                    } else {
                        console.error("Firestore persistence error:", err);
                    }
                    // db will still be available, but offline persistence might not be active
                });
        } else {
            console.log("Skipping Firestore persistence initialization (not in browser environment).");
        }

        console.log("Firebase Auth, Firestore, and Functions services obtained.");

    } catch (error: any) { // Catch synchronous errors from getAuth/getFunctions/getFirestore
        firebaseInitializationError = true;
        console.error("Firebase Service Initialization Failed (Auth/Functions/Firestore)! Error:", error.message || error);
        auth = undefined;
        db = undefined;
        functions = undefined;
    }
} else {
    // App initialization failed or was skipped
    auth = undefined;
    db = undefined;
    functions = undefined;
    if (!firebaseInitializationError) { // Only warn if skipped, error was already logged if failed
        console.warn("Firebase app was not initialized or failed. Services (Auth, Firestore, Functions) will be unavailable.");
    }
}

// Export the initialized services (db might still be initializing persistence)
// Components using 'db' should be aware it might not have persistence fully enabled immediately,
// but the instance itself should be available if app init succeeded.
export { app, auth, db, functions, firestorePersistencePromise };
