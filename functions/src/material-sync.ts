'use server';
import { ai } from './ai-instance';
import { z } from 'zod';
import { db } from './config';
import { Timestamp } from 'firebase-admin/firestore';
import * as functions from 'firebase-functions/v2';
import {logger} from 'firebase-functions/v2';

// --- Input and Output Schemas ---
const SyncMaterialsInputSchema = z.object({
    lat: z.number().describe("Latitude for the location."),
    lng: z.number().describe("Longitude for the location."),
});
// Export the input type
export type SyncMaterialsInput = z.infer<typeof SyncMaterialsInputSchema>;

const SyncMaterialsOutputSchema = z.object({
    syncedCountries: z.number().int().describe("The number of countries for which data was processed (Note: depends on API response structure)."),
    status: z.string().describe("Completion status of the sync flow."),
});
// Export the output type
export type SyncMaterialsOutput = z.infer<typeof SyncMaterialsOutputSchema>;


// --- 2050 Materials API Key ---
const apiKey2050 = process.env['2050_MATERIALS_API_KEY']; // Use correct env var name

if (!apiKey2050) {
    logger.error('CRITICAL: 2050_MATERIALS_API_KEY environment variable is not set. Material sync flow will fail.');
    // Optionally throw an error during server startup if the key is absolutely essential
    // throw new Error('2050_MATERIALS_API_KEY is not configured.');
}

// --- Genkit Flow Definition ---
// Keep internal flow private
const syncMaterialsInternalFlow = ai.defineFlow<
    typeof SyncMaterialsInputSchema,
    typeof SyncMaterialsOutputSchema
>(
    {
        name: 'syncMaterialsFlow', // Rename flow if desired, using 'syncMaterialsFlow' for now
        inputSchema: SyncMaterialsInputSchema,
        outputSchema: SyncMaterialsOutputSchema,
    },
    async (input: SyncMaterialsInput) => {
        logger.info(`[Material Sync Flow (2050)] Starting sync for location: lat=${input.lat}, lng=${input.lng}`);

        // Check if API key is configured before proceeding
        if (!apiKey2050) {
            const errorMsg = '2050 Materials API key is not configured. Cannot sync materials.';
            logger.error(`[Material Sync Flow (2050)] Error: ${errorMsg}`);
            return { syncedCountries: 0, status: `failed: ${errorMsg}` };
        }

        try {
            const materialsRef = db().collection('materialCache'); // Target collection

            const apiUrl = `https://api.2050-materials.com/v1/products?lat=${input.lat}&lon=${input.lng}`; // Use lon for longitude
            logger.info(`[Material Sync Flow (2050)] Fetching from API: ${apiUrl}`);

            const res = await fetch(apiUrl, {
                headers: { Authorization: `Bearer ${apiKey2050}` }
            });

            if (!res.ok) {
                const errorText = await res.text();
                logger.error(`[Material Sync Flow (2050)] API Error (${res.status}): ${errorText}`);
                throw new Error(`2050 Materials API request failed with status ${res.status}`);
            }

            const data = await res.json();

            // --- Firestore Update Logic ---
            // WARNING: The provided logic overwrites a single document per country based on the API response structure.
            // This might not be ideal if you want individual material documents.
            // Review the 'data.products' structure from the 2050 API to ensure this logic is correct.
            // Assuming data.products is an array where each product has a country and materials array.

            if (!data || !Array.isArray(data.products) || data.products.length === 0) {
                logger.info('[Material Sync Flow (2050)] No products found in API response for the location.');
                return { syncedCountries: 0, status: 'completed_no_data' };
            }

            const batch = db().batch();
            let processedCountriesCount = 0;

            data.products.forEach((product: any) => {
                 // Validate product structure (basic example)
                 if (!product.country || !Array.isArray(product.materials)) {
                    logger.warn('[Material Sync Flow (2050)] Skipping product due to missing country or materials array:', product);
                    return;
                 }

                const countryCode = product.country; // Assuming 'country' field exists
                const ref = materialsRef.doc(countryCode); // Use country code as doc ID

                logger.info(`[Material Sync Flow (2050)] Preparing to update/set document for country: ${countryCode}`);
                // This replaces the entire 'items' array for the country document
                batch.set(ref, {
                    items: product.materials, // Assuming product.materials is the array of material objects
                    updatedAt: Timestamp.now(), // Use Firestore server timestamp
                    sourceApi: '2050 Materials', // Add source info
                    sourceLat: input.lat, // Store the coords used for this sync
                    sourceLng: input.lng,
                }, { merge: true }); // Merge ensures updatedAt is updated if doc exists

                processedCountriesCount++;
            });

            if (processedCountriesCount > 0) {
                await batch.commit();
                logger.info(`[Material Sync Flow (2050)] Batch commit successful. Processed data for ${processedCountriesCount} countries.`);
            } else {
                 logger.info('[Material Sync Flow (2050)] No valid products to commit to Firestore.');
            }

            return { syncedCountries: processedCountriesCount, status: 'sync_successful' };

        } catch (error: any) {
             logger.error('[Material Sync Flow (2050)] Error during sync process:', error);
             return { syncedCountries: 0, status: `failed: ${error.message || 'Unknown error'}` };
        }
    }
);

/**
 * Exported async function wrapper for the syncMaterialsFlow.
 * Use this function to invoke the flow.
 */
export async function runSyncMaterials(input: SyncMaterialsInput): Promise<SyncMaterialsOutput> {
    return syncMaterialsInternalFlow(input);
}

export const scheduledMaterialSync = functions.scheduler
  // Define the schedule (e.g., every 24 hours at midnight UTC)
  .onSchedule('every 24 hours', async (event) => {
    logger.log(`[Scheduler] Triggering material sync for default location: lat=39.8283, lng=-98.5795. Event ID: ${event.jobName}`);
    try {
// Import the NEW flow wrapper and its types
      // Prepare the input for the NEW flow using default coordinates
      const input: SyncMaterialsInput = {
        lat: 39.8283,
        lng: -98.5795,
      };

      // Invoke the NEW Genkit flow wrapper
      const result = await runSyncMaterials(input);
      logger.log('[Scheduler] Material sync flow completed successfully:', result);
      

    } catch (error) {
      logger.error('[Scheduler] Error running material sync flow:', error);
    }
  });