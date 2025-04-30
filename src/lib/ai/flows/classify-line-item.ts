// lib/ai/flows/classify-line-item.ts
'use server'; // This function might eventually call a Genkit flow, mark as server-only

import * as z from 'zod';

// Define the expected input schema (the description string)
const ClassifyInputSchema = z.string().min(1, "Description cannot be empty.");

// Define the possible classification types
export type LineItemType = 'MATERIAL' | 'LABOR' | 'COST' | 'UNKNOWN';

// Define the output schema for the classification result
const ClassifyOutputSchema = z.object({
  type: z.enum(['MATERIAL', 'LABOR', 'COST', 'UNKNOWN']).describe("The classified type of the line item."),
  confidence: z.number().min(0).max(1).describe("The confidence score of the classification (0 to 1).")
});
export type ClassifyOutput = z.infer<typeof ClassifyOutputSchema>;


/**
 * Placeholder function to classify a line item description into a category (Material, Labor, Cost).
 * In a real implementation, this would likely call a Genkit flow utilizing a text classification model (like BERT).
 *
 * @param description The text description of the line item.
 * @returns An object containing the classified type and a confidence score.
 * @throws {Error} if the input description is invalid.
 */
export function classifyLineItem(description: string): ClassifyOutput {
  // Validate input
  try {
      ClassifyInputSchema.parse(description);
  } catch (e) {
      console.error("Invalid input for classification:", e);
      // Re-throw or return a default UNKNOWN with low confidence
      // throw new Error("Invalid description provided for classification.");
       return { type: 'UNKNOWN', confidence: 0.0 };
  }


  const lowerDesc = description.toLowerCase();

  // Simple keyword-based classification (placeholder logic)
  // TODO: Replace with a call to a Genkit flow using a proper classification model
  if (lowerDesc.includes('labor') || lowerDesc.includes('install') || lowerDesc.includes('hour') || lowerDesc.includes('hr')) {
    return { type: 'LABOR', confidence: 0.90 }; // Higher confidence for explicit keywords
  }
  if (lowerDesc.includes('material') || lowerDesc.includes('lumber') || lowerDesc.includes('sheetrock') || lowerDesc.includes('drywall') || lowerDesc.includes('paint') || lowerDesc.includes('screw') || lowerDesc.includes('nail') || lowerDesc.includes('pipe') || lowerDesc.includes('wire')) {
    return { type: 'MATERIAL', confidence: 0.85 };
  }
  if (lowerDesc.includes('permit') || lowerDesc.includes('fee') || lowerDesc.includes('tax') || lowerDesc.includes('delivery')) {
    return { type: 'COST', confidence: 0.80 };
  }

  // Default fallback
  return { type: 'UNKNOWN', confidence: 0.50 };
}


// --- Example Usage ---
/*
import { classifyLineItem } from './classify-line-item';

const description1 = "Labor for framing";
const classification1 = classifyLineItem(description1);
console.log(`'${description1}' classified as:`, classification1); // { type: 'LABOR', confidence: 0.9 }

const description2 = "2x4 Lumber studs";
const classification2 = classifyLineItem(description2);
console.log(`'${description2}' classified as:`, classification2); // { type: 'MATERIAL', confidence: 0.85 }

const description3 = "Building Permit Fee";
const classification3 = classifyLineItem(description3);
console.log(`'${description3}' classified as:`, classification3); // { type: 'COST', confidence: 0.8 }

const description4 = "Miscellaneous Supplies";
const classification4 = classifyLineItem(description4);
console.log(`'${description4}' classified as:`, classification4); // { type: 'UNKNOWN', confidence: 0.5 }
*/

// --- TODO: Genkit Flow Implementation ---
/*
'use server';
import { ai } from '@/ai/ai-instance'; // Assuming ai-instance is configured
import { z } from 'genkit';

const ClassifyLineItemInputSchema = z.object({
  description: z.string().describe("The line item description to classify."),
});

const ClassifyLineItemOutputSchema = z.object({
  type: z.enum(['MATERIAL', 'LABOR', 'COST', 'UNKNOWN']).describe("The classified type."),
  confidence: z.number().min(0).max(1).describe("Classification confidence score."),
});

// Example using a hypothetical classification prompt
const classifyPrompt = ai.definePrompt({
  name: 'classifyLineItemPrompt',
  input: { schema: ClassifyLineItemInputSchema },
  output: { schema: ClassifyLineItemOutputSchema },
  prompt: `Classify the following construction estimate line item description into one of these categories: MATERIAL, LABOR, COST, UNKNOWN. Provide a confidence score between 0 and 1.

Description: {{{description}}}

Output JSON:`,
});

export const classifyLineItemFlow = ai.defineFlow<
  typeof ClassifyLineItemInputSchema,
  typeof ClassifyLineItemOutputSchema
>(
  {
    name: 'classifyLineItemFlow',
    inputSchema: ClassifyLineItemInputSchema,
    outputSchema: ClassifyLineItemOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await classifyPrompt(input);
      if (!output) {
        throw new Error('Classification model did not return a valid output.');
      }
      return output;
    } catch (error) {
      console.error("Error in classifyLineItemFlow:", error);
      // Fallback or re-throw
      return { type: 'UNKNOWN', confidence: 0.1 }; // Indicate flow error
    }
  }
);

// Wrapper function to be called by other parts of the app
export async function classifyLineItemWithAI(description: string): Promise<ClassifyOutput> {
   if (!description) return { type: 'UNKNOWN', confidence: 0.0 };
   return classifyLineItemFlow({ description });
}
*/
