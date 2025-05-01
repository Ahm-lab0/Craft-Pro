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
const LineItemOutputSchema = EstimateItemSchema.omit({ id: true }); // Items without IDs initially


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
      const extractionPrompt = `
You are an expert construction estimator assistant. Analyze the following transcribed text and return a JSON array of structured line items.

Input: "${transcribedText}"

Each line item object in the JSON array must include these fields:
- type: Must be exactly one of "MATERIAL", "LABOR", or "COST". Determine based on context. If unsure, use "UNKNOWN".
- description: A concise description of the item or service.
- quantity: The numerical quantity (use 1 if not specified but implied). Null if not applicable.
- unitCost: The numerical cost per unit. Null if not applicable or only total is given. Use a default rate of $25/hour for LABOR if no rate is specified.
- total: The calculated total cost (quantity * unitCost) or the explicitly mentioned total. Null if not calculable.

Rules:
- Extract numbers accurately.
- Infer types based on keywords (e.g., 'labor', 'install' -> LABOR; 'cement', 'lumber' -> MATERIAL; 'fee', 'permit' -> COST). If ambiguous, use 'UNKNOWN'.
- Respond ONLY with the valid JSON array conforming to the schema. Do not include any introductory text, explanations, or markdown formatting.

Example Output Format:
[
  { "type": "MATERIAL", "description": "cement", "quantity": 2, "unitCost": 15.0, "total": 30.0 },
  { "type": "LABOR", "description": "labor", "quantity": 3, "unitCost": 25.0, "total": 75.0 }
]

JSON array:`;

      // Use the configured Gemini model from ai-instance
      const response = await ai.generate({
        prompt: extractionPrompt,
        // model: 'gemini-pro', // Or use the default from ai-instance
      });

      const generatedText = response.text.trim();
      console.log("[Voice Flow] Raw LLM Response for extraction:", generatedText);

      // Attempt to parse the JSON response
      let parsedItems;
      try {
         const cleanedJson = generatedText.replace(/^```json\s*|```$/g, '').trim();
         parsedItems = JSON.parse(cleanedJson);
      } catch (parseError) {
         console.error("[Voice Flow] Failed to parse LLM JSON response:", parseError);
         console.error("[Voice Flow] Raw response was:", generatedText);
         throw new Error("The AI model returned an invalid JSON format.");
      }

      // Validate the parsed items against the internal schema (without ID)
      const validationResult = z.array(LineItemOutputSchema).safeParse(parsedItems);

      if (!validationResult.success) {
        console.error("[Voice Flow] LLM output failed Zod validation:", validationResult.error.errors);
        console.error("[Voice Flow] Parsed data was:", parsedItems);
        throw new Error("The AI model's output did not match the expected item structure.");
      }

      // Add unique IDs to the validated items
      const itemsWithIds: z.infer<typeof EstimateItemSchema>[] = validationResult.data.map((item, index) => ({
        ...item,
        id: `item-${Date.now()}-${index}`, // Generate unique ID
      }));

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
