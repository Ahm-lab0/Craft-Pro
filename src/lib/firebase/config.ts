
import { initializeApp, getApps, getApp, type FirebaseOptions, type FirebaseApp } from "firebase/app";
// Updated import: initializeAuth is needed for persistence settings
import { getAuth, initializeAuth, browserLocalPersistence, browserSessionPersistence, type Auth } from "firebase/auth";
import { getFirestore, initializeFirestore, enableIndexedDbPersistence, type Firestore } from "firebase/firestore"; // Added Firestore type
import { getFunctions, type Functions } from "firebase/functions";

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

// --- START DEBUG LOGGING & VALIDATION ---
console.log("Loaded Firebase Config:");
// Explicitly check and log API Key status
if (firebaseConfig.apiKey && firebaseConfig.apiKey.length > 5 && !firebaseConfig.apiKey.startsWith("YOUR_")) { // Basic length/placeholder check
     console.log("  apiKey: FOUND and looks plausible");
} else {
     console.error("  apiKey: --- !!! MISSING, INVALID, OR A PLACEHOLDER in environment variables !!! ---");
     console.error("  >>> CRITICAL: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in '.env.local' (project root) is correct and you've RESTARTED the Next.js server (pnpm dev). <<<");
}
console.log("  authDomain:", firebaseConfig.authDomain || 'MISSING!');
console.log("  projectId:", firebaseConfig.projectId || 'MISSING!');
console.log("  storageBucket:", firebaseConfig.storageBucket || 'MISSING!');
console.log("  messagingSenderId:", firebaseConfig.messagingSenderId || 'MISSING!');
console.log("  appId:", firebaseConfig.appId || 'MISSING!');
// --- END DEBUG LOGGING & VALIDATION ---

// Check if essential Firebase config variables are present during initialization.
let firebaseInitializationError = false;
const missingVars: string[] = [];

// **CRITICAL CHECK for API KEY**
if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("YOUR_")) missingVars.push("NEXT_PUBLIC_FIREBASE_API_KEY"); // Check placeholder too
if (!firebaseConfig.authDomain) missingVars.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
if (!firebaseConfig.projectId) missingVars.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
// Add checks for other *required* variables if necessary (appId might be crucial too)
if (!firebaseConfig.appId) missingVars.push("NEXT_PUBLIC_FIREBASE_APP_ID");


if (missingVars.length > 0) {
    firebaseInitializationError = true;
    console.error("⛔ CRITICAL Firebase Config Error: The following environment variables are missing, invalid, or placeholders:");
    missingVars.forEach(v => console.error(`  - ${v}`));
    console.error("   Please ensure they are correctly set in your .env.local file (project root)");
    console.error("   or environment variables (for production) and RESTART your development server.");
    console.error("   See the README.md > Set Up Environment Variables section for details.");
}

// Initialize Firebase App
let app: FirebaseApp | undefined;
try {
    if (!firebaseInitializationError) {
        // Use getApp() if already initialized to prevent errors during Next.js hot-reloading
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        console.log("✅ Firebase App Initialized Successfully.");
    } else {
        app = undefined;
        console.warn("⚠️ Firebase App Initialization SKIPPED due to missing/invalid configuration.");
    }
} catch (error: any) {
    firebaseInitializationError = true;
    app = undefined;
    console.error(`⛔ Firebase Initialization Failed! Error: ${error.message || error}`);
    // Log the specific error code if available (helpful for API key issues)
    if (error.code) {
        console.error(`   Firebase Error Code: ${error.code}`);
        if (error.code.includes('invalid-api-key')) {
             console.error("   >>> This often means NEXT_PUBLIC_FIREBASE_API_KEY in '.env.local' is wrong or the server wasn't restarted after changing it. <<<");
        }
    }
    console.error("   Double-check your Firebase config values in .env.local / environment variables and restart.");
}


// Initialize services only if the app was successfully initialized
let auth: Auth | undefined; // Use explicit Auth type
let db: Firestore | undefined; // Use Firestore type explicitly
let functions: Functions | undefined; // Use Functions type

// Store the promise for Firestore persistence initialization
let firestorePersistencePromise: Promise<void> | null = null;

if (app && !firebaseInitializationError) {
    try {
        // Explicitly initialize Auth with persistence setting (defaulting to 'local')
        auth = initializeAuth(app, {
             // Persistence is client-side, check for window
             persistence: typeof window !== 'undefined' ? [browserLocalPersistence, browserSessionPersistence] : undefined
        });
        console.log("✅ Firebase Auth Initialized.");

        functions = getFunctions(app); // Functions can be initialized synchronously
        console.log("✅ Firebase Functions Initialized.");

        // Initialize Firestore with persistence enabled
        db = getFirestore(app);
        console.log("✅ Firebase Firestore Initialized (Persistence setup below).");

        // Enable offline persistence with specific error handling (if running in browser)
        if (typeof window !== 'undefined' && db) {
            firestorePersistencePromise = enableIndexedDbPersistence(db)
                .then(() => {
                    console.log("✅ Firestore offline persistence enabled successfully.");
                })
                .catch((err) => {
                    if (err.code === 'failed-precondition') {
                        console.warn("⚠️ Firestore persistence failed: Multiple tabs open. Persistence might be enabled in another tab.");
                    } else if (err.code === 'unimplemented') {
                        console.warn("⚠️ Firestore persistence failed: Browser does not support offline persistence.");
                    } else {
                        console.error("⛔ Firestore persistence error:", err);
                    }
                    // db will still be available, but offline persistence might not be active
                });
        } else if (!db) {
             console.error("⛔ Cannot enable Firestore persistence: Firestore instance (db) is not available.");
        } else {
            console.log("Skipping Firestore persistence initialization (not in browser environment).");
        }

        console.log("Firebase services obtained.");

    } catch (error: any) { // Catch synchronous errors from initialization functions
        firebaseInitializationError = true; // Mark as error even if app init succeeded but service failed
        console.error("⛔ Firebase Service Initialization Failed (Auth/Functions/Firestore)! Error:", error.message || error);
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
        console.warn("⚠️ Firebase app was not initialized or failed. Services (Auth, Firestore, Functions) will be unavailable.");
    } else {
        // Error already logged during app init attempt
        console.error("⛔ Firebase services (Auth, Firestore, Functions) are unavailable due to initialization failure.");
    }
}

// Export the initialized services (db might still be initializing persistence)
// Components using these MUST check if they are defined before using them.
export { app, auth, db, functions, firestorePersistencePromise };

// Add a check function to be used in components
export function isFirebaseInitialized(): boolean {
    // Check if app is initialized AND the crucial services (auth, db) are available,
    // and no critical initialization error occurred.
    return !!app && !!auth && !!db && !firebaseInitializationError;
}

