// genkit.config.ts
import { configureGenkit } from '@genkit-ai/core';
import { firebase } from '@genkit-ai/firebase';
import { googleAI } from '@genkit-ai/googleai';
// import { openai } from '@genkit-ai/openai'; // OpenAI plugin remains commented out

// Conditionally include OpenAI plugin based on API key presence
const plugins = [
    firebase(), // Firebase plugin for Firestore integration (state/trace store)
    googleAI({ apiKey: process.env.GOOGLE_AI_KEY }), // Google AI plugin for Gemini models
    // Note: @genkit-ai/scheduler was removed as it doesn't exist.
];

// OpenAI plugin logic removed as the package '@genkit-ai/openai' could not be found.
// Voice transcription functionality (Whisper) will be disabled.
// if (process.env.OPENAI_API_KEY) {
//     console.log("OpenAI API Key found, enabling OpenAI plugin (Whisper).");
//     plugins.push(openai({ apiKey: process.env.OPENAI_API_KEY }));
// } else {
//     console.warn("OPENAI_API_KEY not set. OpenAI plugin (Whisper) will be disabled.");
// }

export default configureGenkit({
  plugins: plugins, // Use the dynamically constructed plugins array
  flowStateStore: 'firebase', // Use Firebase Firestore for storing flow states
  traceStore: 'firebase',     // Use Firebase Firestore for storing traces
  logLevel: 'debug',          // Set log level to debug for more detailed output
  enableTracingAndMetrics: true, // Enable Genkit's tracing and metrics features
});

// Note: The OpenAI plugin (and Whisper functionality) is currently disabled
// because the '@genkit-ai/openai' package could not be installed (404 error).
// Re-enable if the correct package name/version is found.

// Note: The @genkit-ai/scheduler plugin has been removed as the package was not found (404 error).
// Flow scheduling must be handled using external tools like Google Cloud Scheduler
// triggering Cloud Functions or HTTP endpoints.
