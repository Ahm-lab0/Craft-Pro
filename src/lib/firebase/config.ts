
import { initializeApp, getApps, getApp, type FirebaseOptions, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

// --- IMPORTANT ---
// Firebase configuration is loaded from environment variables.
// ... (rest of the initial comments explaining env vars remain the same) ...
// ---

console.log("--- Firebase Config Loading ---"); // Log when this module is evaluated

// Use FirebaseOptions type for stricter config definition
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, // API Key is crucial
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID // Optional
};

// --- START DEBUG LOGGING ---
// ... (rest of the debug logging remains the same) ...
// --- END DEBUG LOGGING ---

// Check if essential Firebase config variables are present during initialization.
let firebaseInitializationError = false;
const missingVars: string[] = [];
// ... (rest of the missing variable checks remain the same) ...

if (missingVars.length > 0) {
    firebaseInitializationError = true;
    // ... (rest of the critical error message remains the same) ...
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
    // ... (rest of the initialization failed message remains the same) ...
}

// Function to initialize Firestore with persistence
// Wrap in a function to handle async nature and centralize persistence logic
async function initializeFirestoreWithPersistence(firebaseApp: FirebaseApp): Promise<ReturnType<typeof getFirestore> | undefined> {
    try {
        // Attempt to initialize Firestore with persistence settings
        const firestoreInstance = initializeFirestore(firebaseApp, {
            localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
        });
        // Firestore doesn't have an explicit 'ready' event after initialization with options,
        // but enabling persistence might involve async setup internally.
        // We assume initialization is successful if no error is thrown.
        console.log("Firestore requested initialization with persistence enabled.");
        return firestoreInstance;
    } catch (e: any) {
        console.error("Error initializing Firestore with persistence:", e);
        // Optionally, fall back to default Firestore if persistence fails? Or just let it fail.
        // For now, let's re-throw to indicate a failure in setting up persistence.
        // throw e;
        // Return undefined to signal failure
        return undefined;
    }
}

// Initialize services only if the app was successfully initialized
let auth: ReturnType<typeof getAuth> | undefined;
let db: ReturnType<typeof getFirestore> | undefined; // Initialize as undefined
let functions: ReturnType<typeof getFunctions> | undefined;

let firestoreInitializationPromise: Promise<void> | null = null;

if (app && !firebaseInitializationError) {
    try {
        auth = getAuth(app);
        functions = getFunctions(app); // Functions can be initialized synchronously

        // Initiate Firestore initialization with persistence asynchronously
        firestoreInitializationPromise = initializeFirestoreWithPersistence(app).then(firestoreInstance => {
            if (firestoreInstance) {
                db = firestoreInstance;
                console.log("Firebase Auth, Firestore (with persistence), and Functions services obtained.");
            } else {
                // Handle the case where persistence initialization failed
                console.error("Firestore initialization with persistence failed. Firestore (db) will be unavailable.");
                db = undefined; // Ensure db is explicitly undefined
                // Potentially throw an error or set a global state indicating the issue
            }
        }).catch(error => {
            console.error("Unhandled error during async Firestore initialization:", error);
            db = undefined; // Ensure db is undefined on error
            firebaseInitializationError = true; // Mark overall init as failed
        });

    } catch (error: any) { // Catch synchronous errors from getAuth/getFunctions
        firebaseInitializationError = true;
        console.error("Firebase Service Initialization Failed (Auth/Functions)! Error:", error.message || error);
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

// Export the initialized services (db might still be undefined initially)
// Components using 'db' need to be aware it might be initializing or failed.
// Consider adding a way to check Firestore readiness if needed.
export { app, auth, db, functions, firestoreInitializationPromise };
