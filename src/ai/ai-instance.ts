import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

export const ai = genkit({
  promptDir: './prompts',
  plugins: [
    googleAI({
      // Use the GOOGLE_AI_KEY variable name as specified in lib/ai/flow.ts
      apiKey: process.env.GOOGLE_AI_KEY,
    }),
  ],
  // Explicitly set the default model if desired, otherwise uses Google AI default
  // model: 'googleai/gemini-2.0-flash',
});
