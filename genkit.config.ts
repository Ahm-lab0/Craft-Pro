// genkit.config.ts
import { configureGenkit } from '@genkit-ai/core';
import { firebase } from '@genkit-ai/firebase';
// Zod is typically imported and used directly within flows/tools, not as a dedicated plugin.
// import { zod } from '@genkit-ai/zod';
import { googleAI } from '@genkit-ai/googleai'; // Assuming Google AI is the primary provider based on GOOGLE_AI_KEY
import { openai } from '@genkit-ai/openai'; // Include OpenAI plugin

export default configureGenkit({
  plugins: [
    firebase(), // Firebase plugin for state storage, tracing, etc.
    googleAI({ apiKey: process.env.GOOGLE_AI_KEY }), // Google AI plugin (primary)
    // If you intend to use OpenAI as well, uncomment and provide the key
    openai({ apiKey: process.env.OPENAI_API_KEY }), // OpenAI plugin (requires OPENAI_API_KEY env var)
    // zod(), // Zod is used directly, no plugin needed
  ],
  flowStateStore: 'firebase', // Store flow state in Firestore
  traceStore: 'firebase', // Store traces in Firestore
  logLevel: 'debug', // Set log level (debug, info, warn, error)
  enableTracingAndMetrics: true, // Enable tracing
});

// NOTE: Ensure you have OPENAI_API_KEY set in your environment variables if using the OpenAI plugin.
