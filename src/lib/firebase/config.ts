// lib/firebase/config.ts
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, enableIndexedDbPersistence } from "firebase/firestore"; // Updated import for persistence
import { getFunctions } from "firebase/functions";
import { type FirebaseOptions } from "firebase/app";

// --- Firebase Config Loading ---
// These MUST start with NEXT_PUBLIC_ to be exposed client-side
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
const requiredVars = [
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_APP_ID',
];
const missingVars: string[] = [];

console.log("--- Firebase Client Config Check ---");
requiredVars.forEach(varName => {
  const value = process.env[varName];
  const isMissing = !value || value.startsWith('YOUR_') || value.length < 5; // Basic check
  // Log found status conditionally
  if (varName === 'NEXT_PUBLIC_FIREBASE_API_KEY') {
     // More specific check for API key format (basic)
     const plausibleApiKey = value && value.length > 10 && !value.includes(' ') && !value.startsWith('YOUR_');
     if (plausibleApiKey) {
         console.log("  apiKey: FOUND and looks plausible");
     } else {
         console.error("  apiKey: --- !!! MISSING, INVALID, OR A PLACEHOLDER in environment variables !!! ---");
         console.error("  >>> CRITICAL: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in '.env.local' (project root) is correct and you've RESTARTED the Next.js server (pnpm dev). <<<");
     }
     if (isMissing || !plausibleApiKey) missingVars.push(varName);
  } else {
     console.log(`  ${varName.replace('NEXT_PUBLIC_FIREBASE_', '').toLowerCase()}:`, isMissing ? `--- !!! MISSING, INVALID, OR PLACEHOLDER !!! ---` : 'FOUND');
     if (isMissing) missingVars.push(varName);
  }
});
// Log optional vars if present
console.log("  storageBucket:", firebaseConfig.storageBucket || 'MISSING (Optional)');
console.log("  messagingSenderId:", firebaseConfig.messagingSenderId || 'MISSING (Optional)');
console.log("  measurementId:", firebaseConfig.measurementId || 'MISSING (Optional)');

if (missingVars.length > 0) {
    firebaseInitializationError = true;
    console.error("⛔ CRITICAL Firebase Config Error: The following environment variables are missing, invalid, or placeholders:");
    missingVars.forEach(v => console.error(`  - ${v}`));
    console.error("   Please ensure they are correctly set in your .env.local file (project root)");
    console.error("   or environment variables (for production) and RESTART your development server.");
    console.error("   See the README.md > Set Up Environment Variables section for details."); // Added pointer to README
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
        console.log("Initializing Firestore with persistence (client-side)...");
        // Attempt to enable persistence
        const firestore = getFirestore(firebaseApp); // Get instance first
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
            // Even if persistence fails, Firestore can still work online
        });
        return firestore; // Return the instance
    } catch (e) {
        console.error("Error initializing Firestore:", e);
        // Fallback to standard Firestore if persistence setup throws unexpected error
        return getFirestore(firebaseApp);
    }
}

// Check if running client-side before initializing client services
if (typeof window !== 'undefined' && !firebaseInitializationError) {
    try {
        // Initialize app only once
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        auth = getAuth(app);
        // Initialize Firestore with persistence (async)
        // Note: This makes 'db' potentially undefined initially, handle this in components
        initializeFirestoreWithPersistence(app).then(firestoreInstance => {
             db = firestoreInstance;
             console.log("Async Firestore initialization complete.");
        }).catch(error => {
             console.error("Async Firestore initialization failed:", error);
             // db remains undefined
        });
        functions = getFunctions(app);
        console.log("Firebase App, Auth, Functions initialized (Client). Firestore init started.");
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
        console.warn("Firebase Client Initialization SKIPPED due to configuration errors.");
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
export const isFirebaseInitialized = (): boolean => {
  return !firebaseInitializationError && !!app && !!auth && !!db;
};

// Export potentially undefined services. Components MUST check before use.
export { app, auth, db, functions };