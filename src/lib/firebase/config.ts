
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

// --- IMPORTANT ---
// Firebase configuration is loaded from environment variables.
// For variables to be accessible in the browser (client-side), Next.js requires
// them to be prefixed with `NEXT_PUBLIC_`.
// These variables MUST be defined in a `.env.local` file in the project root.
// See README.md for detailed setup instructions.
//
// If you encounter `FirebaseError: Firebase: Error (auth/api-key-not-valid...)`,
// it almost certainly means these variables are missing, incorrect, or the
// development server was not restarted after creating/modifying `.env.local`.
// ---

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID // Optional
};

// Check if essential Firebase config variables are present during initialization.
// If these are missing, Firebase SDK calls (especially Auth) will likely fail with 'auth/api-key-not-valid'.
let firebaseInitializationError = false;
if (
    !firebaseConfig.apiKey ||
    !firebaseConfig.authDomain ||
    !firebaseConfig.projectId
) {
    firebaseInitializationError = true;
    // This warning is logged on the server during build/startup and potentially in the browser console.
    console.error(`
    !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
    ! CRITICAL FIREBASE CONFIG ERROR:                                              !
    ! Missing one or more required Firebase environment variables.                 !
    ! This is the MOST LIKELY cause of 'auth/api-key-not-valid' errors.            !
    !                                                                              !
    ! Please ensure the following variables are correctly set in your .env.local   !
    ! file and prefixed with NEXT_PUBLIC_:                                         !
    !   - NEXT_PUBLIC_FIREBASE_API_KEY=${firebaseConfig.apiKey ? '****** (set)' : 'MISSING!'} !
    !   - NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${firebaseConfig.authDomain ? firebaseConfig.authDomain : 'MISSING!'} !
    !   - NEXT_PUBLIC_FIREBASE_PROJECT_ID=${firebaseConfig.projectId ? firebaseConfig.projectId : 'MISSING!'} !
    !   - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET (optional but recommended)           !
    !   - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID (optional)                      !
    !   - NEXT_PUBLIC_FIREBASE_APP_ID (optional)                                   !
    !                                                                              !
    ! >>> After adding/modifying .env.local, YOU MUST RESTART your development server <<< !
    ! >>>                        (e.g., stop 'npm run dev' and run it again).         <<< !
    !                                                                              !
    ! Failure to configure these WILL result in errors like 'auth/api-key-not-valid'.!
    ! See README.md for detailed setup instructions.                               !
    !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
    `);
    // Consider throwing an error in development to make the issue more apparent
    // if (process.env.NODE_ENV === 'development') {
    //   throw new Error("Critical Firebase configuration missing. Check .env.local and restart the server.");
    // }
}


// Initialize Firebase
// Use getApp() if already initialized to prevent errors during Next.js hot-reloading
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
let auth: ReturnType<typeof getAuth> | undefined;
let db: ReturnType<typeof getFirestore> | undefined;
let functions: ReturnType<typeof getFunctions> | undefined;

// Attempt initialization only if essential config seems present
if (!firebaseInitializationError) {
    try {
      // Initialize services, potentially catching errors if config is bad but passed the initial check
      auth = getAuth(app);
      db = getFirestore(app);
      functions = getFunctions(app); // Initialize Functions
    } catch (error: any) {
      firebaseInitializationError = true; // Mark as error state
      console.error("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!");
      console.error("! Firebase Service Initialization Failed!      !");
      console.error("! Even though initial config checks passed,    !");
      console.error("! initializing Firebase services failed.       !");
      console.error("! This might indicate an incorrect value in    !");
      console.error("! your .env.local file (e.g., invalid format). !");
      console.error("! Please double-check your NEXT_PUBLIC_ vars   !");
      console.error("! and RESTART the development server.          !");
      console.error("! Underlying Error:", error.message || error);
      console.error("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!");
      // Clear the potentially partially initialized variables
      auth = undefined;
      db = undefined;
      functions = undefined;
    }
} else {
    // Ensure variables are undefined if the initial check failed
    auth = undefined;
    db = undefined;
    functions = undefined;
    console.warn("Firebase services (Auth, Firestore, Functions) were NOT initialized due to missing configuration. App functionality requiring Firebase will fail.");
}


export { app, auth, db, functions };
