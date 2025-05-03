// lib/firebase/config.ts
import { initializeApp, getApps, getApp, type FirebaseApp, FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, enableIndexedDbPersistence, CACHE_SIZE_UNLIMITED } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

// --- Firebase Config Loading ---
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID, // Optional
};

// --- Environment Variable Validation (Client-Side) ---
let firebaseInitializationError = false;
const requiredVars: (keyof FirebaseOptions)[] = [
  'apiKey',
  'authDomain',
  'projectId',
  'appId',
];
const missingVars: string[] = [];

console.log("--- Firebase Client Config Check ---");
requiredVars.forEach(key => {
    // Construct the expected environment variable name
    const envVarName = `NEXT_PUBLIC_FIREBASE_${key.toUpperCase().replace('ID', '_ID')}`; // Approximate mapping
    const value = firebaseConfig[key];
    const isMissing = !value || (typeof value === 'string' && (value.startsWith('YOUR_') || value.length < 5)); // Basic check

    if (key === 'apiKey') {
        // More specific check for API key format (basic)
        const plausibleApiKey = value && typeof value === 'string' && value.length > 10 && !value.includes(' ') && !value.startsWith('YOUR_');
        if (plausibleApiKey) {
            console.log("  apiKey: FOUND and looks plausible");
        } else {
            console.error("  apiKey: --- !!! MISSING, INVALID, OR A PLACEHOLDER in environment variables !!! ---");
            console.error(`  >>> CRITICAL: Ensure ${envVarName} in '.env.local' (project root) is correct and you've RESTARTED the Next.js server (pnpm dev). <<<`);
        }
        if (isMissing || !plausibleApiKey) missingVars.push(envVarName);
    } else {
        console.log(`  ${key}:`, isMissing ? `--- !!! MISSING, INVALID, OR PLACEHOLDER (${envVarName}) !!! ---` : 'FOUND');
        if (isMissing) missingVars.push(envVarName);
    }
});

// Log optional vars if present
console.log("  storageBucket:", firebaseConfig.storageBucket || 'MISSING (Optional - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET)');
console.log("  messagingSenderId:", firebaseConfig.messagingSenderId || 'MISSING (Optional - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID)');
console.log("  measurementId:", firebaseConfig.measurementId || 'MISSING (Optional - NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID)');

if (missingVars.length > 0) {
    firebaseInitializationError = true;
    console.error("⛔ CRITICAL Firebase Config Error: The following environment variables are missing, invalid, or placeholders:");
    missingVars.forEach(v => console.error(`  - ${v}`));
    console.error("   Please ensure they are correctly set in your .env.local file (project root)");
    console.error("   or environment variables (for production) and RESTART your development server.");
    console.error("   See the README.md > Set Up Environment Variables section for details.");
} else {
    console.log("✅ Firebase Client Config: All required variables appear to be present.");
}
console.log("------------------------------------");


// --- Initialize Firebase ---
let app: FirebaseApp | undefined;
let auth: ReturnType<typeof getAuth> | undefined;
let db: ReturnType<typeof getFirestore> | undefined;
let functions: ReturnType<typeof getFunctions> | undefined;

// Function to initialize Firestore with persistence (run only client-side)
async function initializeFirestoreWithPersistence(firebaseApp: FirebaseApp): Promise<ReturnType<typeof getFirestore>> {
    if (typeof window === 'undefined') {
        // Server-side: initialize without persistence or return standard Firestore
        console.log("Initializing Firestore (server-side/no persistence).");
        return getFirestore(firebaseApp);
    }
    try {
        console.log("Attempting to initialize Firestore with persistence (client-side)...");
        // Initialize with persistence settings
        const firestore = initializeFirestore(firebaseApp, {
            cacheSizeBytes: CACHE_SIZE_UNLIMITED, // Example: Use unlimited cache size
            // Removed deprecated experimentalTabSynchronization
        });

        // Enable persistence after initialization
        await enableIndexedDbPersistence(firestore)
        .then(() => {
            console.log("Firestore offline persistence enabled successfully.");
        })
        .catch((err) => {
            if (err.code === 'failed-precondition') {
                console.warn("Firestore Persistence Error (failed-precondition): Multiple tabs open? Persistence may be disabled in this tab.");
            } else if (err.code === 'unimplemented') {
                console.warn("Firestore Persistence Error (unimplemented): Browser does not support offline persistence.");
            } else {
                console.error("Firestore Persistence Error:", err);
            }
        });
        return firestore; // Return the instance
    } catch (e: any) {
        console.error("Error initializing Firestore:", e);
        // Fallback to standard Firestore if persistence setup throws unexpected error
        return getFirestore(firebaseApp);
    }
}


// Check if running client-side before initializing client services
if (typeof window !== 'undefined' && !firebaseInitializationError) {
    try {
        // Initialize app only once
        console.log("Initializing Firebase App (Client)...");
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        console.log("Firebase App Initialized.");

        console.log("Initializing Firebase Auth...");
        auth = getAuth(app);
        console.log("Firebase Auth Initialized.");

        console.log("Initializing Firebase Functions...");
        functions = getFunctions(app);
        console.log("Firebase Functions Initialized.");

        // Initialize Firestore with persistence (async)
        // Note: This makes 'db' potentially undefined until the promise resolves
        initializeFirestoreWithPersistence(app)
            .then(firestoreInstance => {
                db = firestoreInstance;
                console.log("Async Firestore initialization complete.");
            })
            .catch(error => {
                console.error("Async Firestore initialization failed:", error);
                // db remains undefined, potentially set error state if needed globally
                firebaseInitializationError = true; // Mark init as failed if Firestore setup fails
            });

    } catch (error: any) {
        firebaseInitializationError = true;
        console.error(`Firebase Client Initialization Failed! Error: ${error.message || error}`);
        app = undefined;
        auth = undefined;
        db = undefined;
        functions = undefined;
    }
} else {
    if (firebaseInitializationError) {
        console.error("⛔ Firebase Client Initialization SKIPPED due to configuration errors.");
    } else {
        // This might run during SSR/build, services will be undefined server-side here
        // console.log("Firebase Client Services SKIPPED (Server-side Rendering or Build)");
    }
    app = undefined;
    auth = undefined;
    db = undefined;
    functions = undefined;
}

// Function to check if Firebase was initialized successfully (client-side check)
// Checks if the app instance exists AND the error flag is false.
// Note: `db` might still be initializing asynchronously when this is first called.
export const isFirebaseInitialized = (): boolean => {
  return !firebaseInitializationError && !!app;
};

// Export potentially undefined services. Components MUST check before use,
// especially `db` which initializes asynchronously.
export { app, auth, db, functions };