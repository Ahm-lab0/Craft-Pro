// src/ai/flows/material-estimate.flow.ts
'use server';
/**
 * @fileOverview Defines a Genkit flow to estimate material costs for a project using AI and stream the results.
 *
 * - materialCostFlow - The main Genkit flow function.
 * - MaterialCostInputSchema - Input schema (projectId).
 * - MaterialCostStreamSchema - Schema for streamed output chunks.
 * - MaterialCostOutputSchema - Schema for the final output of the flow.
 */

import { defineFlow } from 'genkit'; // Use correct import path
import { z } from 'zod';
import { ai } from '@/ai/ai-instance'; // Use central AI instance
import { db as adminDb } from '@/lib/firebase/server'; // Use server-side admin db
import { vertexAI } from '@genkit-ai/googleai'; // Import vertexAI

// Define Zod schemas

// Input: Project ID
const MaterialCostInputSchema = z.string().describe("The ID of the project to estimate materials for.");
export type MaterialCostInput = z.infer<typeof MaterialCostInputSchema>;

// Streamed Output Chunk: Individual material estimate
const MaterialCostStreamSchema = z.object({
    material: z.string().describe("The name of the material."),
    estimatedCost: z.number().describe("The estimated cost for this material."),
});
export type MaterialCostStream = z.infer<typeof MaterialCostStreamSchema>;

// Final Output: Status of the operation
const MaterialCostOutputSchema = z.object({
    status: z.string().describe("The final status of the streaming operation (e.g., 'complete')."),
});
export type MaterialCostOutput = z.infer<typeof MaterialCostOutputSchema>;

// Define the flow
export const materialCostFlow = defineFlow(
  {
    name: 'materialCostEstimate', // Flow name used for invocation
    inputSchema: MaterialCostInputSchema,
    outputSchema: MaterialCostOutputSchema, // Define the final output schema
    streamSchema: MaterialCostStreamSchema, // Define the schema for streamed chunks
  },
  async (projectId, { sendChunk, stream }) => { // Destructure stream and flowControls
    console.log(`[Material Estimate Flow] Starting for project ID: ${projectId}`);

    try {
      // 1. Fetch materials from the Firestore subcollection
      const materialsRef = adminDb.collection(`projects/${projectId}/materials`);
      const materialsSnap = await materialsRef.get();

      if (materialsSnap.empty) {
        console.log(`[Material Estimate Flow] No materials found for project ${projectId}.`);
        // Optionally send a status chunk or just complete
        // await stream.write({ status: 'no_materials' }); // Example status chunk
        return { status: 'no_materials_found' };
      }

      const materials = materialsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      console.log(`[Material Estimate Flow] Found ${materials.length} materials.`);

      // 2. Prepare prompt for AI
      // Consider sending smaller batches if the material list is very long
      const prompt = `Estimate the current market costs for the following construction materials needed for project ID ${projectId}. Provide the estimate for each material individually in JSON format {"material": "material_name", "estimatedCost": cost_number}. Materials List: ${JSON.stringify(materials)}`;

      // 3. Generate streamed response from AI
      console.log("[Material Estimate Flow] Calling AI generateStream...");
       // Use the specific model defined (ensure it's configured in ai-instance or genkit.config)
      const { stream: aiStream, response } = ai.generateStream({
        model: vertexAI('gemini-1.5-flash'), // Use the specified Vertex AI model
        prompt: prompt,
        // The output schema for the *entire* response is complex if streaming individual items.
        // We rely on parsing chunks based on the streamSchema instead.
        // output: { schema: z.array(MaterialCostStreamSchema) } // Less useful for streaming chunks
      });

      // 4. Process stream chunks
      console.log("[Material Estimate Flow] Processing AI stream...");
      for await (const chunk of aiStream) {
        const textContent = chunk.text?.trim();
        if (textContent) {
          try {
            // Attempt to parse the chunk as JSON based on the streamSchema
            // This assumes the LLM returns each item as a separate JSON object string, potentially on new lines.
            // More robust parsing might be needed depending on the LLM's actual output format.
             // Simple check if it looks like JSON before parsing
             if (textContent.startsWith('{') && textContent.endsWith('}')) {
                const estimateChunk = JSON.parse(textContent);
                // Validate the parsed chunk against the stream schema
                const validationResult = MaterialCostStreamSchema.safeParse(estimateChunk);
                if (validationResult.success) {
                    console.log("[Material Estimate Flow] Sending valid chunk:", validationResult.data);
                    await sendChunk(validationResult.data); // Send validated chunk
                } else {
                    console.warn("[Material Estimate Flow] Received chunk failed validation:", validationResult.error.errors, "Chunk:", textContent);
                }
             } else {
                  console.warn("[Material Estimate Flow] Received non-JSON chunk:", textContent);
             }
          } catch (parseError) {
            console.warn(`[Material Estimate Flow] Failed to parse chunk: "${textContent}". Error: ${parseError}`);
            // Handle parsing errors (e.g., ignore, log, send error chunk)
          }
        }
      }
      await response; // Wait for the full response promise to resolve

      console.log("[Material Estimate Flow] Stream processing finished.");
      return { status: 'complete' }; // Final status

    } catch (error: any) {
        console.error(`[Material Estimate Flow] Error during flow execution for project ${projectId}:`, error);
         // Optionally send an error chunk if the stream interface supports it
         // stream.error(error); // Or stream.write({ error: ... })
        // Re-throw or return an error status
        // throw error;
         return { status: `error: ${error.message || 'Unknown error'}` };
    }
  }
);

// Note: MaterialListSchema from the prompt seems unused as the flow streams individual items.
// Ensure the Firestore path `projects/${projectId}/materials` is correct.
// The stream parsing logic assumes the LLM provides individual JSON objects per material. Adjust if the LLM provides one large array or a different format.
// Ensure 'gemini-1.5' via Vertex is correctly configured in your Genkit setup.
// Consider adding input validation for projectId at the start.
