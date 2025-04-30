
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

// Ensure environment variables are prefixed with NEXT_PUBLIC_ to be available client-side
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID // Optional
};

// Check if essential Firebase config variables are present
if (
    !firebaseConfig.apiKey ||
    !firebaseConfig.authDomain ||
    !firebaseConfig.projectId
) {
    console.warn(`
    ********************************************************************************
    * Firebase environment variables seem to be missing or incomplete.             *
    * Ensure NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,       *
    * and NEXT_PUBLIC_FIREBASE_PROJECT_ID are set in your .env.local file.         *
    * See README.md for setup instructions.                                        *
    * Firebase features like Auth and Firestore might not work correctly.          *
    ********************************************************************************
    `);
    // Note: This warning might appear multiple times depending on how Next.js bundles.
    // The actual 'auth/api-key-not-valid' error occurs client-side if the key is invalid there.
}


// Initialize Firebase
// Use getApp() if already initialized to prevent errors during hot-reloading
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app); // Initialize Functions

export { app, auth, db, functions };
