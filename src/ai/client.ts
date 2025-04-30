
'use client';
import type { generateClientAcceptancePage } from './flows/generate-client-acceptance-page'; // Import the type
import { runFlow } from '@genkit-ai/next/client'; // Ensure correct import, use runFlow instead of genkitClient

// Use runFlow to call the flow by its name
export const callGenerateClientAcceptancePage = async (input: Parameters<typeof generateClientAcceptancePage>[0]) => {
  return runFlow<typeof generateClientAcceptancePage>(
    'generateClientAcceptancePageFlow', // Pass the flow name as the first argument
    input // Pass the input data as the second argument
  );
};

// Add other flow client calls here as needed
