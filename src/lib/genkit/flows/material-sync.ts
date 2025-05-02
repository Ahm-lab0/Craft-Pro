'use server';
/**
 * @fileOverview Defines a Genkit flow to sync material data from the 2050 Materials API to Firestore based on coordinates.
 *
 * - syncMaterialsFlow - The main Genkit flow function.
 * - SyncMaterialsInputSchema - Input schema for the flow (lat/lng).
 * - SyncMaterialsOutputSchema - Output schema for the flow.
 */

import { ai } from '@/ai/ai-instance'; // Use the central AI instance
import { z } from 'zod';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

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
    console.error('CRITICAL: 2050_MATERIALS_API_KEY environment variable is not set. Material sync flow will fail.');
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
        description: "Fetches material data from 2050 Materials API based on lat/lng, then syncs results to Firestore 'materialCache'.",
    },
    async (input) => {
        console.log(`[Material Sync Flow (2050)] Starting sync for location: lat=${input.lat}, lng=${input.lng}`);

        // Check if API key is configured before proceeding
        if (!apiKey2050) {
            const errorMsg = '2050 Materials API key is not configured. Cannot sync materials.';
            console.error(`[Material Sync Flow (2050)] Error: ${errorMsg}`);
            return { syncedCountries: 0, status: `failed: ${errorMsg}` };
        }

        try {
            const adminApp = getFirebaseAdminApp();
            const db = getFirestore(adminApp);
            const materialsRef = db.collection('materialCache'); // Target collection

            const apiUrl = `https://api.2050-materials.com/v1/products?lat=${input.lat}&lon=${input.lng}`; // Use lon for longitude
            console.log(`[Material Sync Flow (2050)] Fetching from API: ${apiUrl}`);

            const res = await fetch(apiUrl, {
                headers: { Authorization: `Bearer ${apiKey2050}` }
            });

            if (!res.ok) {
                const errorText = await res.text();
                console.error(`[Material Sync Flow (2050)] API Error (${res.status}): ${errorText}`);
                throw new Error(`2050 Materials API request failed with status ${res.status}`);
            }

            const data = await res.json();

            // --- Firestore Update Logic ---
            // WARNING: The provided logic overwrites a single document per country based on the API response structure.
            // This might not be ideal if you want individual material documents.
            // Review the 'data.products' structure from the 2050 API to ensure this logic is correct.
            // Assuming data.products is an array where each product has a country and materials array.

            if (!data || !Array.isArray(data.products) || data.products.length === 0) {
                console.log('[Material Sync Flow (2050)] No products found in API response for the location.');
                return { syncedCountries: 0, status: 'completed_no_data' };
            }

            const batch = db.batch();
            let processedCountriesCount = 0;

            data.products.forEach((product: any) => {
                 // Validate product structure (basic example)
                 if (!product.country || !Array.isArray(product.materials)) {
                    console.warn('[Material Sync Flow (2050)] Skipping product due to missing country or materials array:', product);
                    return;
                 }

                const countryCode = product.country; // Assuming 'country' field exists
                const ref = materialsRef.doc(countryCode); // Use country code as doc ID

                console.log(`[Material Sync Flow (2050)] Preparing to update/set document for country: ${countryCode}`);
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
                console.log(`[Material Sync Flow (2050)] Batch commit successful. Processed data for ${processedCountriesCount} countries.`);
            } else {
                 console.log('[Material Sync Flow (2050)] No valid products to commit to Firestore.');
            }

            return { syncedCountries: processedCountriesCount, status: 'sync_successful' };

        } catch (error: any) {
             console.error('[Material Sync Flow (2050)] Error during sync process:', error);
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

// Remove the old runMaterialSync function if it's no longer needed or update its callers.
// For now, keeping the old export commented out for reference if needed during refactoring.
// export async function runMaterialSync(input: MaterialSyncInput): Promise<MaterialSyncOutput> { ... }
// export type { MaterialSyncInput, MaterialSyncOutput } from './material-sync-old'; // If types were different
