
'use client';
import type { generateClientAcceptancePage} from './flows/generate-client-acceptance-page'; // Import the type
import { genkitClient } from '@genkit-ai/next/client'; // Ensure correct import

export const callGenerateClientAcceptancePage = genkitClient.flow<typeof generateClientAcceptancePage>(
    'generateClientAcceptancePageFlow'
);

// Add other flow client calls here as needed
