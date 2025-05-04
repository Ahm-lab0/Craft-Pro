'use server';
/**
 * @fileOverview Defines a Genkit flow to classify clients into categories.
 *
 * - clientClassificationFlow - The main Genkit flow function.
 */

import { defineFlow } from 'genkit';
import { z } from 'zod';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getFirestore } from 'firebase-admin/firestore';
import type { Client } from '@/types/client'; // Import the Client type
import { ai } from '@/ai/ai-instance'; // Use central AI instance
import { geminiPro } from '@genkit-ai/googleai'; // Import specific model

// Define the possible client categories
const ClientCategorySchema = z.enum(['high-value', 'repeat', 'prospect', 'inactive']).describe("The category the client falls into.");
export type ClientCategory = z.infer<typeof ClientCategorySchema>;

// Input Schema: Client ID
const ClientClassificationInputSchema = z.object({
    clientId: z.string().min(1, "Client ID cannot be empty."),
});
export type ClientClassificationInput = z.infer<typeof ClientClassificationInputSchema>;


// Define the Genkit flow
export const clientClassificationFlow = defineFlow(
  {
    name: 'clientClassificationFlow', // Renamed flow name
    inputSchema: ClientClassificationInputSchema,
    outputSchema: ClientCategorySchema, // The output is one of the defined categories
    description: "Classifies a client based on their interaction history and project data.",
  },
  async ({ clientId }) => { // Destructure clientId from input
    console.log(`[Client Classification Flow] Starting classification for client ID: ${clientId}`);

    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);
        // Fetch the client document - assuming clients are stored under users/{userId}/clients/{clientId}
        // If clients are top-level, change path to db.collection('clients').doc(clientId)
        // *** Needs clarification on where client docs are stored - assuming top-level for now ***
        const clientDocRef = db.collection('clients').doc(clientId);
        const clientDoc = await clientDocRef.get();

        if (!clientDoc.exists) {
            console.error(`[Client Classification Flow] Client with ID ${clientId} not found.`);
            // Return a default or throw error based on requirements
            // Returning 'prospect' as a fallback, adjust if needed
            return 'prospect';
             // Or: throw new Error(`Client with ID ${clientId} not found.`);
        }

        const client = clientDoc.data() as Client; // Cast fetched data

        // Adapt prompt based on available Client fields
        // Using projects array length for count, lastContacted for activity
        // Omitting avgBudget and paymentStatus as they are not in the current Client type
        const prompt = `
Classify the following construction client based on their data into ONE of these categories: high-value, repeat, prospect, inactive.

Client Data:
- Name: ${client.name || 'N/A'}
- Company: ${client.company || 'N/A'}
- Project Count: ${client.projects?.length || 0}
- Linked Estimates Count: ${client.linkedEstimates?.length || 0}
- Last Contacted: ${client.lastContacted ? (client.lastContacted instanceof Date ? client.lastContacted.toLocaleDateString() : 'N/A') : 'N/A'}
- Notes: ${client.notes?.substring(0, 100) || 'None'}

Based on project count, estimate links, and last contact date, determine the most appropriate category.
Respond ONLY with the single category name (e.g., "repeat").
`;

        console.log(`[Client Classification Flow] Prompting AI for client ${clientId}...`);
        const { output } = await ai.generate({
            model: geminiPro, // Use the specified model
            prompt: prompt,
            config: { temperature: 0.3 }, // Adjust temperature for classification
        });

        if (!output) {
             throw new Error("AI model did not return a response.");
        }
        const category = output.text?.trim().toLowerCase() || 'prospect'; // Default to prospect if empty

        console.log(`[Client Classification Flow] AI classified client ${clientId} as: ${category}`);

        // Validate the output against the schema
        const validation = ClientCategorySchema.safeParse(category);
        if (!validation.success) {
             console.warn(`[Client Classification Flow] AI response "${category}" is not a valid category. Defaulting to 'prospect'.`);
             return 'prospect'; // Return default on invalid response
        }

        return validation.data; // Return the validated category

    } catch (error: any) {
        console.error(`[Client Classification Flow] Error classifying client ${clientId}:`, error);
        // Fallback or re-throw error
        // Returning 'prospect' as a safe default on error
        return 'prospect';
        // Or: throw new Error(`Failed to classify client: ${error.message}`);
    }
  }
);

// Exported wrapper function (optional, but good practice)
export async function runClientClassification(input: ClientClassificationInput): Promise<ClientCategory> {
    return clientClassificationFlow(input);
}


// --- Notes ---
// 1. Client Data Location: The code currently assumes clients are stored in a top-level `/clients` collection.
//    If they are stored under `/users/{userId}/clients`, the Firestore query `db.collection('clients').doc(clientId)` needs to be updated.
//    This flow might need the `userId` as input if clients are nested.
// 2. Client Type Fields: The prompt uses fields based on the current `Client` type in `src/types/client.ts`. Fields like `avgBudget` and `paymentStatus` mentioned in the user prompt are not present and thus omitted from the AI prompt.
// 3. Error Handling: Basic error handling included. Returns 'prospect' as a default category on error or invalid AI response.
// 4. Model Selection: Uses `geminiPro`. Ensure this model is appropriate and configured.
```]></content>
  </change>
  <change>
    <file>src/ai/dev.ts</file>
    <description>Register the new client classification flow with the Genkit dev server.</description>
    <content><![CDATA[
import '@/ai/flows/generate-client-acceptance-page.ts';
import '@/ai/flows/process-voice-estimate.ts'; // Voice processing flow
import '@/ai/flows/extract-items-from-text.ts'; // Text extraction flow
import '@/ai/flows/process-estimate-image.ts'; // Image processing flow
import '@/ai/flows/autoFollowUpReminderFlow.ts'; // Import the reminder flow
import '@/ai/flows/generateMonthlyReportFlow.ts'; // Import the report flow
import '@/ai/flows/assignRole.ts'; // Import the new assignRole flow
import '@/lib/genkit/flows/material-sync.ts'; // Import the new material sync flow (syncMaterialsFlow)
import '@/lib/genkit/flows/aggregateReports.ts'; // Import the new aggregate reports flow
import '@/ai/flows/client-classification.flow.ts'; // Import the new client classification flow

// Import schedulers so they are registered with the dev server/deployment
// import '@/ai/schedulers/reminderScheduler.ts'; // Removed - no longer defines scheduler
// import '@/ai/schedulers/monthlyReportScheduler.ts'; // Removed - no longer defines scheduler


// Other flows used by server actions don't need explicit registration here
// if they are directly exported and imported by the action files.

console.log("Genkit Dev Server: Loaded flows (client acceptance, voice, text, image, reminder, report, assign role, material sync, aggregate reports, client classification). Scheduling must be handled externally.");


    
```