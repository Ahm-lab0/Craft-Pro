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
    // Construct the expected environment variable name (simplified)
    const envVarName = `NEXT_PUBLIC_FIREBASE_${key.replace(/([A-Z])/g, '_$1').toUpperCase()}`; // Handle camelCase conversion
    const value = firebaseConfig[key];
    // Check if value is missing, explicitly undefined, or a common placeholder
    const isMissing = !value || (typeof value === 'string' && (value.startsWith('YOUR_') || value.length < 5));

    if (key === 'apiKey') {
        // More specific check for API key format (basic)
        // An API key should not contain spaces and be reasonably long.
        const plausibleApiKey = value && typeof value === 'string' && value.length > 10 && !value.includes(' ') && !value.startsWith('YOUR_');
        if (plausibleApiKey) {
            console.log("  apiKey: FOUND and looks plausible");
        } else {
            console.error("  apiKey: --- !!! MISSING, INVALID, OR A PLACEHOLDER in environment variables !!! ---");
            console.error(`  >>> CRITICAL: Ensure ${envVarName} in '.env.local' (project root) is correct and you've RESTARTED the Next.js server (pnpm dev). <<<`);
        }
        // Add to missingVars list if it's missing OR not plausible
        if (isMissing || !plausibleApiKey) missingVars.push(envVarName);
    } else {
        // Check other required variables
        console.log(`  ${key}:`, isMissing ? `--- !!! MISSING, INVALID, OR PLACEHOLDER (${envVarName}) !!! ---` : 'FOUND');
        if (isMissing) missingVars.push(envVarName);
    }
});

// Log optional vars status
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


// --- Initialize Firebase App ---
let app: FirebaseApp | undefined;
try {
    if (!firebaseInitializationError) {
        // Use getApp() if already initialized to prevent errors during Next.js hot-reloading
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        console.log("Firebase App Initialized Successfully.");
    } else {
        app = undefined; // Ensure app is undefined if config is bad
        console.warn("Firebase App Initialization SKIPPED due to missing/invalid configuration.");
    }
} catch (error: any) {
    firebaseInitializationError = true; // Set error flag on initialization exception
    app = undefined;
    console.error(`Firebase App Initialization Failed! Error: ${error.message || error}`);
}


// --- Initialize Firestore with Persistence (Client-Side Only) ---
let db: ReturnType<typeof getFirestore> | undefined;
let dbInitializationPromise: Promise<ReturnType<typeof getFirestore>> | null = null;

async function initializeFirestoreWithPersistence(firebaseApp: FirebaseApp): Promise<ReturnType<typeof getFirestore>> {
    if (typeof window === 'undefined') {
        console.log("Initializing Firestore (server-side/no persistence).");
        return getFirestore(firebaseApp); // No persistence on server
    }
    try {
        console.log("Attempting to initialize Firestore with persistence (client-side)...");
        // Initialize Firestore first
        const firestore = initializeFirestore(firebaseApp, {
            cacheSizeBytes: CACHE_SIZE_UNLIMITED,
        });

        // Then enable persistence
        await enableIndexedDbPersistence(firestore);
        console.log("Firestore offline persistence enabled successfully.");
        return firestore;
    } catch (err: any) {
        if (err.code === 'failed-precondition') {
            console.warn("Firestore Persistence Error (failed-precondition): Multiple tabs open? Persistence may be disabled in this tab.");
            // Fallback: Return Firestore instance without persistence enabled in this tab
             return getFirestore(firebaseApp);
        } else if (err.code === 'unimplemented') {
            console.warn("Firestore Persistence Error (unimplemented): Browser does not support offline persistence.");
            // Fallback: Return standard Firestore instance
             return getFirestore(firebaseApp);
        } else {
            console.error("Firestore Persistence Error:", err);
            // Fallback: Return standard Firestore instance
            return getFirestore(firebaseApp);
        }
    }
}

// Initialize Firestore only if app is available and client-side
if (app && typeof window !== 'undefined' && !firebaseInitializationError) {
    dbInitializationPromise = initializeFirestoreWithPersistence(app)
        .then(firestoreInstance => {
            db = firestoreInstance;
            console.log("Async Firestore initialization complete.");
            return db; // Resolve the promise with the instance
        })
        .catch(error => {
            console.error("Async Firestore initialization failed:", error);
            firebaseInitializationError = true; // Mark init as failed if Firestore setup fails
            db = undefined;
            throw error; // Re-throw to indicate failure
        });
} else {
    db = undefined; // Ensure db is undefined if app init failed or server-side
}


// --- Initialize Other Services (Client-Side Only) ---
let auth: ReturnType<typeof getAuth> | undefined;
let functions: ReturnType<typeof getFunctions> | undefined;

if (app && !firebaseInitializationError) { // Ensure app is initialized before getting other services
    try {
        auth = getAuth(app);
        functions = getFunctions(app);
        console.log("Firebase Auth and Functions services obtained.");
    } catch (error: any) {
        firebaseInitializationError = true;
        console.error("Error obtaining Firebase Auth/Functions:", error.message || error);
        auth = undefined;
        functions = undefined;
    }
} else {
    // Ensure services are undefined if app init failed
    auth = undefined;
    functions = undefined;
     if (typeof window !== 'undefined') { // Only log this warning client-side
        if (firebaseInitializationError) {
             console.error("⛔ Firebase Client Services (Auth, Functions) unavailable due to initialization failure.");
        } else if (!app) {
             console.warn("Firebase app not initialized. Services (Auth, Functions) unavailable.");
        }
     }
}


// Function to check if Firebase was initialized successfully
export const isFirebaseInitialized = (): boolean => {
  // Check if app exists AND the explicit error flag is false
  return !firebaseInitializationError && !!app;
};

// Export potentially undefined services. Components using them MUST check for their existence.
// Especially `db` which initializes asynchronously. Use `await getDbInstance()` where needed.
export { app, auth, db, functions };

// Optional: Export a function to safely get the DB instance after async init
export async function getDbInstance(): Promise<ReturnType<typeof getFirestore> | undefined> {
    if (db) return db; // Already initialized
    if (dbInitializationPromise) {
        try {
            return await dbInitializationPromise; // Wait for async initialization
        } catch {
            return undefined; // Init failed
        }
    }
    // Attempt initialization if not already started and app exists (e.g., if called server-side initially)
    if (app && !firebaseInitializationError && !dbInitializationPromise) {
        console.log("Attempting direct Firestore initialization in getDbInstance.");
        try {
            db = getFirestore(app); // Basic init if async failed or wasn't triggered
            return db;
        } catch (error) {
             console.error("Direct Firestore initialization failed in getDbInstance:", error);
             return undefined;
        }
    }
    return undefined; // Not initialized or app failed
}

// Example usage of getDbInstance
// async function someFunction() {
//   const firestoreDb = await getDbInstance();
//   if (firestoreDb) {
//     // Use firestoreDb
//   } else {
//     // Handle case where db is not available
//   }
// }
