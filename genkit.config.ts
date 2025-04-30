// genkit.config.ts
import { configureGenkit } from '@genkit-ai/core';
import { firebase } from '@genkit-ai/firebase';
// Assuming you might use zod for schema definitions within Genkit, though it's often used directly.
// import { zod } from '@genkit-ai/zod'; // Genkit doesn't have a dedicated zod plugin, zod is imported directly in flows.
import { googleAI } from '@genkit-ai/googleai'; // Assuming Google AI is used based on previous context
// import { openai } from '@genkit-ai/openai'; // Uncomment if using OpenAI

export default configureGenkit({
  plugins: [
    firebase(), // Firebase plugin for state storage, tracing, etc.
    googleAI({ apiKey: process.env.GOOGLE_AI_KEY }), // Google AI plugin
    // zod(), // Zod is typically imported and used directly, not as a plugin
    // openai(), // Uncomment if using OpenAI plugin
  ],
  flowStateStore: 'firebase', // Store flow state in Firestore
  traceStore: 'firebase', // Store traces in Firestore
  logLevel: 'debug', // Set log level (debug, info, warn, error)
  enableTracingAndMetrics: true, // Enable tracing
});
