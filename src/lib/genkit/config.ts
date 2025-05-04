import { genkit } from 'genkit';
import { googleAI, geminiPro, vertexAI } from '@genkit-ai/googleai';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin SDK - Requires server environment with credentials
// Ensure this runs only once, ideally using a helper like getFirebaseAdminApp
try {
    if (require('@/lib/firebase/server').getFirebaseAdminApp) { // Check if helper exists
        require('@/lib/firebase/server').getFirebaseAdminApp();
    } else {
        // Basic initialization (less robust than getFirebaseAdminApp)
         if (admin.apps.length === 0) { // Check if not already initialized
            initializeApp();
            console.log("Firebase Admin SDK initialized directly in genkit/config.ts");
         }
    }
} catch (e) {
    console.error("Failed to initialize Firebase Admin SDK in genkit/config.ts:", e);
    // Handle initialization error, maybe throw or log differently
}

// Get Firestore instance - Requires Admin SDK to be initialized
let db: ReturnType<typeof getFirestore>;
try {
    db = getFirestore();
} catch (e) {
     console.error("Failed to get Firestore instance in genkit/config.ts. Ensure Admin SDK is initialized.", e);
     // Handle Firestore initialization error
     // db = undefined; // Or provide a fallback if necessary
}


// --- Environment Variable Checks ---
if (!process.env.GOOGLE_API_KEY) {
    console.warn("GOOGLE_API_KEY environment variable not set. Google AI plugin might not function correctly.");
}
if (!process.env.GOOGLE_PROJECT_ID) {
    console.warn("GOOGLE_PROJECT_ID environment variable not set. Google AI and Vertex AI plugins might require it.");
}
// --- End Environment Variable Checks ---


export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env.GOOGLE_API_KEY, // Use environment variable
      // projectId: process.env.GOOGLE_PROJECT_ID // projectId is often implicitly handled or optional
    }),
    vertexAI({
      projectId: process.env.GOOGLE_PROJECT_ID, // Required for Vertex AI
      location: 'us-central1' // Specify desired location
    })
  ],
  // defaultModel: geminiPro // defaultModel is not a standard Genkit config option, model is specified per call
});

// Export db if needed elsewhere, but ensure it's handled correctly if initialization failed
export { db };

// Note: Directly initializing Firebase Admin and Genkit in the same file can be complex.
// Consider separating concerns:
// - Firebase Admin initialization in a dedicated server-side file (like lib/firebase/server.ts).
// - Genkit configuration in genkit.config.ts (for build-time/CLI).
// - Genkit runtime instance creation possibly in a dedicated AI instance file (like src/ai/ai-instance.ts).
