'use server';
/**
 * @fileOverview Defines the Genkit flow for transcribing voice audio and extracting structured line items.
 * NOTE: Transcription part is currently DISABLED because the '@genkit-ai/openai' package could not be installed.
 *
 * - processVoiceEstimateFlow - The main Genkit flow function for transcription and extraction.
 */

import { z } from 'zod';
import { ai } from '@/ai/ai-instance'; // Use central AI instance
import type { GenkitError } from '@genkit-ai/core';
// Import shared types from dedicated files
import { EstimateItemSchema } from '@/types/estimate-types';
import { VoiceEstimateInputSchema, VoiceEstimateOutputSchema, type VoiceEstimateInput, type VoiceEstimateOutput } from '@/types/voice-types';

// Define the specific schema for the items extracted from voice (internal use, before adding ID)
// Allow for string quantity/cost initially, parse later
const RawLineItemOutputSchema = z.object({
  type: z.enum(['MATERIAL', 'LABOR', 'COST', 'UNKNOWN']),
  description: z.string(),
  quantity: z.union([z.number(), z.string()]).optional().nullable(), // Allow string initially
  unit_cost: z.union([z.number(), z.string()]).optional().nullable(), // Allow string initially, renamed to match prompt
  total: z.union([z.number(), z.string()]).optional().nullable(), // Allow string initially
});


// Define the Genkit flow using the central AI instance
// This is the ONLY export from this file.
export const processVoiceEstimateFlow = ai.defineFlow<
  typeof VoiceEstimateInputSchema, // Use imported schema
  typeof VoiceEstimateOutputSchema // Use imported schema
>(
  {
    name: 'processVoiceEstimateFlow', // Critical: Name used by runFlow
    inputSchema: VoiceEstimateInputSchema, // Use imported schema
    outputSchema: VoiceEstimateOutputSchema, // Use imported schema
    description: 'Transcribes audio input and extracts structured estimate items.',
  },
  async (input: VoiceEstimateInput): Promise<VoiceEstimateOutput> => {
    console.log(`[Voice Flow] Starting process for audio buffer (size: ${input.audioBuffer.length}, type: ${input.mimeType})...`);

    // --- TRANSCRIPTION PART (DISABLED) ---
    // ... (transcription logic remains commented out as before) ...
    // --- END TRANSCRIPTION PART (DISABLED) ---

    // Placeholder for transcribed text since transcription is disabled
    const transcribedText = "Two bags of cement at fifteen dollars, three hours labor"; // Use example text
    console.warn("[Voice Flow] Transcription is disabled. Using placeholder text:", transcribedText);
    // --- MOCK IMPLEMENTATION (Remove when transcription works) ---
    if (!transcribedText) {
         return { items: [], error: "Transcription is disabled and no placeholder text available." };
    }


    // --- STRUCTURED EXTRACTION PART ---
    try {
      console.log("[Voice Flow] Attempting structured extraction from text:", transcribedText);
      // Updated prompt for multilingual support and clearer instructions
      const extractionPrompt = `
You are a multilingual estimate parser for construction. Read the input and return a structured JSON array of line items.

Supported languages: English, Spanish, German.

Examples:
- "Dos paneles de yeso a doce dólares" → [{"type": "MATERIAL", "description": "paneles de yeso", "quantity": 2, "unit_cost": 12, "total": 24}]
- "Cuatro horas de trabajo a veinticinco" → [{"type": "LABOR", "description": "trabajo", "quantity": 4, "unit_cost": 25, "total": 100}]
- "Zwei Stunden Arbeit für etwa 30 Euro" → [{"type": "LABOR", "description": "Arbeit", "quantity": 2, "unit_cost": 30, "total": 60}]
- "Two bags of cement, around 15 bucks each" → [{"type": "MATERIAL", "description": "cement", "quantity": 2, "unit_cost": 15.0, "total": 30.0}]
- "Zwei Säcke Zement zu 15 Euro" → [{"type": "MATERIAL", "description": "Zement", "quantity": 2, "unit_cost": 15, "total": 30}]


Each item must include:
- type: MATERIAL or LABOR
- description: what was said
- quantity: number only
- unit_cost: number only (use closest inferred value if vague like "about 30")
- total: quantity * unit_cost

Do not include explanations. Only return a strict JSON array of objects.

Input: """${transcribedText}"""
JSON array:`; // Added JSON array hint

      // Use the configured Gemini model from ai-instance
      const response = await ai.generate({
        prompt: extractionPrompt,
        // model: 'gemini-pro', // Or use the default from ai-instance
         config: { temperature: 0.2 }, // Lower temperature for more predictable JSON structure
      });

      const generatedText = response.text.trim();
      console.log("[Voice Flow] Raw LLM Response for extraction:", generatedText);

      // Attempt to parse the JSON response
      let parsedItems;
      try {
         // Clean potential markdown code fences
         const cleanedJson = generatedText.replace(/^```json\s*|```$/g, '').trim();
         parsedItems = JSON.parse(cleanedJson);
      } catch (parseError) {
         console.error("[Voice Flow] Failed to parse LLM JSON response:", parseError);
         console.error("[Voice Flow] Raw response was:", generatedText);
         throw new Error("The AI model returned an invalid JSON format.");
      }

      // Validate the parsed items against the internal RAW schema (without ID, allowing strings for numbers)
      const validationResult = z.array(RawLineItemOutputSchema).safeParse(parsedItems);

      if (!validationResult.success) {
        console.error("[Voice Flow] LLM output failed Zod validation:", validationResult.error.errors);
        console.error("[Voice Flow] Parsed data was:", parsedItems);
        throw new Error("The AI model's output did not match the expected item structure.");
      }

      // Convert and validate to the final EstimateItemSchema with numbers and IDs
      const itemsWithIds: z.infer<typeof EstimateItemSchema>[] = validationResult.data.map((item, index) => {
        const quantity = typeof item.quantity === 'string' ? parseFloat(item.quantity.replace(/[^0-9.]/g, '')) : item.quantity;
        const unitCost = typeof item.unit_cost === 'string' ? parseFloat(item.unit_cost.replace(/[^0-9.]/g, '')) : item.unit_cost;
        const total = typeof item.total === 'string' ? parseFloat(item.total.replace(/[^0-9.]/g, '')) : item.total;

        // Validate the final structure (with numbers) using the correct schema
        const finalItemData = {
           id: `item-${Date.now()}-${index}`, // Generate unique ID
           type: item.type,
           description: item.description,
           quantity: !isNaN(quantity ?? NaN) ? quantity : null,
           unitCost: !isNaN(unitCost ?? NaN) ? unitCost : null, // Rename unit_cost to unitCost
           total: !isNaN(total ?? NaN) ? total : null,
        };

        const finalValidation = EstimateItemSchema.safeParse(finalItemData);
        if (!finalValidation.success) {
            console.warn(`[Voice Flow] Final validation failed for item ${index}:`, finalValidation.error.errors, "Processed Data:", finalItemData);
            // Handle invalid item, e.g., return a default structure or filter it out
             return { // Return a default UNKNOWN item on final validation failure
                id: `item-invalid-${Date.now()}-${index}`,
                type: 'UNKNOWN',
                description: item.description || "Invalid item data",
                quantity: null,
                unitCost: null,
                total: null,
            };
        }
        return finalValidation.data;
      });


      console.log(`[Voice Flow] Successfully extracted and validated ${itemsWithIds.length} items.`);
      return { items: itemsWithIds, error: null };

    } catch (error: any) {
      console.error('[Voice Flow] Error during structured extraction:', error);
      const errorMessage = (error as GenkitError)?.message || error?.toString() || 'An unknown error occurred during item extraction.';
      return { items: [], error: `Item extraction failed: ${errorMessage}` };
    }
  }
);

// --- Error Handling Note ---
// This flow now returns an object { items: [], error: "..." } on failure,
// which the calling API route (/api/voice-to-text) should handle appropriately.
