// functions/src/material-sync.ts
import * as functions from 'firebase-functions/v2';
import { runFlow } from '@genkit-ai/flow/server'; // Use server import for flows in functions
import { runMaterialSync } from '@/lib/genkit/flows/material-sync'; // Import the wrapper function
import type { MaterialSyncInput } from '@/lib/genkit/flows/material-sync'; // Import types if needed for input

// Define the scheduled function using functions/v2/scheduler
export const scheduledMaterialSync = functions.scheduler
  // Define the schedule (e.g., every 24 hours at midnight UTC)
  .onSchedule('every 24 hours', async (event) => {
    console.log(`[Scheduler] Triggering material sync for location: US. Event ID: ${event.jobName}`);
    try {
      // Prepare the input for the flow
      const input: MaterialSyncInput = {
        location: 'US', // Default location, consider making this configurable
        // material: 'Optional search term' // Optional: Add if needed
      };

      // Invoke the Genkit flow using the exported wrapper function
      const result = await runMaterialSync(input);
      console.log('[Scheduler] Material sync flow completed successfully:', result);
      return null; // Indicate successful completion to Cloud Functions

    } catch (error) {
      console.error('[Scheduler] Error running material sync flow:', error);
      // Optionally rethrow the error or return a specific error response
      // Depending on Cloud Functions error handling strategy
      // throw error;
      return null; // Indicate completion even if the flow failed internally
    }
  });
