// genkit.config.ts
import { configureGenkit } from '@genkit-ai/core';
import { firebase } from '@genkit-ai/firebase';
import { googleAI } from '@genkit-ai/googleai';
// import { openai } from '@genkit-ai/openai'; // OpenAI plugin removed due to installation issues

// Conditionally include OpenAI plugin based on API key presence
const plugins = [
    firebase(),
    googleAI({ apiKey: process.env.GOOGLE_AI_KEY }),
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
  flowStateStore: 'firebase',
  traceStore: 'firebase',
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});

// Note: The OpenAI plugin (and Whisper functionality) is currently disabled
// because the '@genkit-ai/openai' package could not be installed (404 error).
// Re-enable if the correct package name/version is found.
