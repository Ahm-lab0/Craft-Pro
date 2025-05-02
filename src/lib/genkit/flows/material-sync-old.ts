'use server';
/**
 * @fileOverview Defines a Genkit flow to sync material data from the 1build API to Firestore.
 * (OLD VERSION - Kept for reference, replaced by 2050 Materials sync)
 *
 * - materialSyncFlow - The main Genkit flow function.
 * - MaterialSyncInputSchema - Input schema for the flow.
 * - MaterialSyncOutputSchema - Output schema for the flow.
 */

import { ai } from '@/ai/ai-instance'; // Use the central AI instance
import { z } from 'zod';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { GraphQLClient, gql } from 'graphql-request'; // Import gql for query definition

// --- Input and Output Schemas ---
const MaterialSyncInputSchema = z.object({
    material: z.string().optional().describe("Optional search term for materials. Defaults to 'construction materials'."),
    location: z.string().min(1, "Location is required.").describe("The location (e.g., city, state, postal code) for pricing data."),
});
export type MaterialSyncInput = z.infer<typeof MaterialSyncInputSchema>;

const MaterialSyncOutputSchema = z.object({
    syncedItems: z.number().int().describe("The number of material items synced to Firestore."),
    status: z.string().describe("Completion status of the sync flow."),
});
export type MaterialSyncOutput = z.infer<typeof MaterialSyncOutputSchema>;


// --- GraphQL Client Setup ---
const oneBuildApiKey = process.env.ONEBUILD_API_KEY; // Use non-public env var name
const graphqlEndpoint = 'https://gateway-external.1build.com/';

if (!oneBuildApiKey) {
    console.error('CRITICAL: ONEBUILD_API_KEY environment variable is not set. Material sync flow will fail.');
    // Optionally throw an error during server startup if the key is absolutely essential
    // throw new Error('ONEBUILD_API_KEY is not configured.');
}

const client = new GraphQLClient(graphqlEndpoint, {
  headers: {
    // Conditionally add header only if key exists
    ...(oneBuildApiKey && { '1build-api-key': oneBuildApiKey }),
  }
});

// --- GraphQL Query ---
// Use gql tag for syntax highlighting and potential future tooling
const materialQuery = gql`
  query GetMaterialSources($search: String!, $location: String!) {
    sources(input: {
      searchTerm: $search
      location: $location
      first: 50 # Fetch up to 50 items per request
    }) {
      nodes {
        id
        name
        calculatedUnitRateUsdCents
        materialRateUsdCents
        laborRateUsdCents
        # Add any other fields you need from the 1build API
      }
    }
  }
`;

// --- Genkit Flow Definition ---
const materialSyncInternalFlow = ai.defineFlow<
    typeof MaterialSyncInputSchema,
    typeof MaterialSyncOutputSchema
>(
    {
        name: 'materialSyncFlow_1Build', // Renamed flow name
        inputSchema: MaterialSyncInputSchema,
        outputSchema: MaterialSyncOutputSchema,
        description: "Fetches material data from 1build API based on search and location, then syncs results to Firestore 'materialCache'.",
    },
    async (input) => {
        console.log(`[Material Sync Flow (1Build)] Starting sync for location: ${input.location}, search: ${input.material || 'default'}`);

        // Check if API key is configured before proceeding
        if (!oneBuildApiKey) {
            const errorMsg = '1build API key is not configured. Cannot sync materials.';
            console.error(`[Material Sync Flow (1Build)] Error: ${errorMsg}`);
            return { syncedItems: 0, status: `failed: ${errorMsg}` };
        }

        try {
            const adminApp = getFirebaseAdminApp();
            const db = getFirestore(adminApp);
            const materialsRef = db.collection('materialCache'); // Target collection

            const variables = {
                search: input.material || 'construction materials', // Default search term
                location: input.location,
            };

            console.log(`[Material Sync Flow (1Build)] Sending GraphQL request to ${graphqlEndpoint}...`);
            // Type the response expected from the GraphQL query
            interface MaterialNode {
                id: string;
                name: string;
                calculatedUnitRateUsdCents: number | null;
                materialRateUsdCents: number | null;
                laborRateUsdCents: number | null;
            }
            interface QueryResponse {
                sources: {
                    nodes: MaterialNode[];
                };
            }

            const data = await client.request<QueryResponse>(materialQuery, variables);

            if (!data?.sources?.nodes) {
                 console.warn('[Material Sync Flow (1Build)] No material nodes found in the API response.');
                 return { syncedItems: 0, status: 'completed_no_data' };
            }

            const nodesToSync = data.sources.nodes;
            console.log(`[Material Sync Flow (1Build)] Received ${nodesToSync.length} material items from API.`);

            // Use Firestore batch write for efficiency
            const batch = db.batch();
            let validItemsCount = 0;

            nodesToSync.forEach((node) => {
                // Basic validation: Ensure node has an ID
                if (!node || !node.id) {
                    console.warn('[Material Sync Flow (1Build)] Skipping item due to missing ID:', node);
                    return;
                }
                const docRef = materialsRef.doc(node.id); // Use 1build ID as Firestore doc ID
                batch.set(docRef, {
                    ...node,
                    lastUpdated: Timestamp.now(), // Use Firestore server timestamp
                    syncLocation: input.location, // Store the location context of this data
                     sourceApi: '1Build', // Add source info
                }, { merge: true }); // Merge to update existing docs or create new ones
                validItemsCount++;
            });

            if (validItemsCount > 0) {
                 await batch.commit();
                 console.log(`[Material Sync Flow (1Build)] Batch commit successful. Synced ${validItemsCount} items to Firestore.`);
            } else {
                 console.log('[Material Sync Flow (1Build)] No valid items to commit to Firestore.');
            }


            return { syncedItems: validItemsCount, status: 'sync_successful' };

        } catch (error: any) {
             console.error('[Material Sync Flow (1Build)] Error during sync process:', error);
             // Log specific GraphQL errors if available
             if (error.response?.errors) {
                 console.error('[Material Sync Flow (1Build)] GraphQL Errors:', JSON.stringify(error.response.errors, null, 2));
             }
             return { syncedItems: 0, status: `failed: ${error.message || 'Unknown error'}` };
        }
    }
);

/**
 * Exported async function wrapper for the materialSyncFlow.
 * (OLD VERSION)
 */
export async function runMaterialSync_1Build(input: MaterialSyncInput): Promise<MaterialSyncOutput> {
    // Call the internal flow definition
    return materialSyncInternalFlow(input);
}
