import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
// import {openai} from '@genkit-ai/openai'; // OpenAI plugin removed due to installation issues

export const ai = genkit({
  promptDir: './prompts',
  plugins: [
    googleAI({
      // Use the GOOGLE_AI_KEY variable name as specified in lib/ai/flow.ts
      apiKey: process.env.GOOGLE_AI_KEY,
    }),
    // openai({ apiKey: process.env.OPENAI_API_KEY }), // OpenAI plugin removed
  ],
  // Explicitly set the default model if desired, otherwise uses Google AI default
  // model: 'googleai/gemini-1.5-flash', // Changed model to 1.5 flash
});
