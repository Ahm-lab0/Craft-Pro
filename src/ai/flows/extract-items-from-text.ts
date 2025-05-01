'use server';
/**
 * @fileOverview Defines the Genkit flow for extracting structured estimate items from text.
 *
 * - extractItemsFromText - The main server action function to handle text extraction.
 * - ExtractItemsInput - The input type for the extractItemsFromText function.
 * - ProcessEstimateOutput - The shared output type (reused from image processing).
 */

import { z } from 'zod';
import { ai } from '@/ai/ai-instance';
// Reuse the EstimateItemSchema and ProcessEstimateOutput from the image processing flow
import { EstimateItemSchema, type ProcessEstimateOutput } from './process-estimate-image';

// Input Schema: Transcribed text
const ExtractItemsInputSchema = z.object({
  transcribedText: z.string().min(1, "Transcribed text cannot be empty.").describe("The text transcribed from voice input."),
  // Optional: Add default labor rate or other context if needed
  // defaultLaborRate: z.number().optional().describe("Default hourly rate for labor if not specified."),
});
export type ExtractItemsInput = z.infer<typeof ExtractItemsInputSchema>;

// Define the prompt for the LLM
const extractItemsPrompt = ai.definePrompt({
  name: 'extractEstimateItemsPrompt',
  input: { schema: ExtractItemsInputSchema },
  // Output should be the ProcessEstimateOutput schema (array of items + error)
  // We ask the model to generate the array of items directly.
  output: { schema: z.object({ items: z.array(EstimateItemSchema.omit({ id: true })) }) }, // Model outputs items without IDs
  prompt: `You are an expert in parsing construction estimates. Analyze the following transcribed text and extract structured line items. For each item, determine its type (MATERIAL, LABOR, or COST), description, quantity, unit cost, and total cost.

Rules:
- If quantity or unit cost are mentioned, calculate the total.
- If only a total is mentioned, use that.
- If unit cost is missing for LABOR, assume a default rate of $25/hour (unless a rate is provided in the text).
- If only description is mentioned, classify as COST with null quantity/cost/total unless context implies otherwise.
- Be precise with descriptions. Extract numbers accurately.
- Output ONLY a JSON object containing a single key "items", where the value is an array of item objects matching the required schema.

Transcribed Text:
{{{transcribedText}}}

Output JSON:`,
});

// Define the Genkit flow for text extraction
export const extractItemsFromTextFlow = ai.defineFlow<
  typeof ExtractItemsInputSchema,
  typeof ProcessEstimateOutputSchema // Reuse the output schema
>(
  {
    name: 'extractItemsFromTextFlow',
    inputSchema: ExtractItemsInputSchema,
    outputSchema: ProcessEstimateOutputSchema,
    description: 'Extracts structured estimate items from transcribed text using an LLM.',
  },
  async (input) => {
    try {
      console.log(`[Text Flow] Starting item extraction from text: "${input.transcribedText.substring(0, 100)}..."`);

      // Call the LLM prompt
      const { output } = await extractItemsPrompt(input);

      if (!output || !Array.isArray(output.items)) {
        console.error('[Text Flow] LLM did not return a valid "items" array:', output);
        throw new Error('Failed to extract items from the text. The AI model returned an invalid response.');
      }

      // Add unique IDs to the extracted items
      const itemsWithIds: z.infer<typeof EstimateItemSchema>[] = output.items.map((item, index) => ({
        ...item,
        id: `item-${Date.now()}-${index}`, // Generate unique ID
      }));

      console.log(`[Text Flow] Successfully extracted ${itemsWithIds.length} items.`);

      // Return the result matching the ProcessEstimateOutput schema
      return {
        items: itemsWithIds,
        error: null,
      };

    } catch (error: any) {
      console.error('[Text Flow] Error during item extraction flow:', error);
      const errorMessage = error.message || 'An unknown error occurred during text item extraction.';
      return { items: [], error: errorMessage };
    }
  }
);

// Optional wrapper function (useful if called directly, less needed if using runFlow)
// export async function extractItemsFromText(input: ExtractItemsInput): Promise<ProcessEstimateOutput> {
//   return extractItemsFromTextFlow(input);
// }
