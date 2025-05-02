// functions/src/material-sync.ts
import * as functions from 'firebase-functions/v2';
import { runFlow } from '@genkit-ai/flow/server'; // Use server import for flows in functions
// Import the NEW flow wrapper and its types
import { runSyncMaterials } from '@/lib/genkit/flows/material-sync';
import type { SyncMaterialsInput } from '@/lib/genkit/flows/material-sync';

// Default coordinates for the scheduled sync (e.g., central US)
// TODO: Consider making these configurable or fetching based on region
const DEFAULT_LAT = 39.8283; // Example: Center of US
const DEFAULT_LNG = -98.5795;

// Define the scheduled function using functions/v2/scheduler
export const scheduledMaterialSync = functions.scheduler
  // Define the schedule (e.g., every 24 hours at midnight UTC)
  .onSchedule('every 24 hours', async (event) => {
    console.log(`[Scheduler] Triggering material sync for default location: lat=${DEFAULT_LAT}, lng=${DEFAULT_LNG}. Event ID: ${event.jobName}`);
    try {
      // Prepare the input for the NEW flow using default coordinates
      const input: SyncMaterialsInput = {
        lat: DEFAULT_LAT,
        lng: DEFAULT_LNG,
      };

      // Invoke the NEW Genkit flow wrapper
      const result = await runSyncMaterials(input);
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
