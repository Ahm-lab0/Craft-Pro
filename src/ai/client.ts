
'use client';
import { runFlow } from '@genkit-ai/next/client'; // Ensure correct import, use runFlow instead of genkitClient

// --- Type Re-exports (Previously in flow files) ---
// Re-export necessary input/output types for client-side usage
// These are needed because the flow files themselves can only export the async function due to 'use server'

// Types for generateClientAcceptancePageFlow
export type GenerateClientAcceptancePageInput = {
  quoteId: string;
};
export type GenerateClientAcceptancePageOutput = {
  acceptancePageUrl: string;
};

// Types for processVoiceEstimateFlow (assuming VoiceEstimateInput and VoiceEstimateOutput are needed client-side)
// If not needed client-side, these can be removed.
// Note: Buffer cannot be directly used client-side in the same way. Adjust if called from client.
// export type { VoiceEstimateInput, VoiceEstimateOutput } from '@/types/voice-types'; // If VoiceEstimateInput/Output needed

// Types for extractItemsFromTextFlow (assuming ExtractItemsInput and ProcessEstimateOutput needed client-side)
export type ExtractItemsInput = {
  transcribedText: string;
};
// If ProcessEstimateOutput is needed client-side (e.g., for state)
// export type { ProcessEstimateOutput } from '@/types/estimate-types';

// --- Flow Callers ---

// Use runFlow to call the flow by its name
export const callGenerateClientAcceptancePage = async (input: GenerateClientAcceptancePageInput) => {
  // Pass the expected input/output types as generics to runFlow for type safety
  return runFlow<GenerateClientAcceptancePageInput, GenerateClientAcceptancePageOutput>(
    'generateClientAcceptancePageFlow', // Pass the flow name as the first argument
    input // Pass the input data as the second argument
  );
};

// Client-side caller for extractItemsFromTextFlow
// export const callExtractItemsFromText = async (input: ExtractItemsInput) => {
//   return runFlow<ExtractItemsInput, ProcessEstimateOutput>(
//     'extractItemsFromTextFlow',
//     input
//   );
// };

// Note: Calling processVoiceEstimateFlow directly from the client might be complex
// due to the Buffer input. It's usually called via an API route like /api/voice-to-text.

// Add other flow client calls here as needed
