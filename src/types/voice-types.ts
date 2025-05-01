
import { z } from 'zod';
import { EstimateItemSchema } from './estimate-types'; // Import shared item schema

// Input Schema: Expecting a Buffer containing the audio data, its MIME type, and the user ID
export const VoiceEstimateInputSchema = z.object({
  audioBuffer: z.instanceof(Buffer).describe('The audio data as a Buffer.'),
  mimeType: z.string().default('audio/webm').describe('The MIME type of the audio (e.g., audio/webm, audio/mp3, audio/wav).'),
  userId: z.string().min(1, "User ID is required.").describe("The Firebase UID of the authenticated user."), // Add userId
});
export type VoiceEstimateInput = z.infer<typeof VoiceEstimateInputSchema>;

// Output Schema: Array of structured estimate items from voice processing
// Re-use the EstimateItemSchema from the shared types
export const VoiceEstimateOutputSchema = z.object({
    items: z.array(EstimateItemSchema).describe("The structured line items extracted from the voice input."),
    error: z.string().nullable().describe("Any error message encountered during processing."), // Include error field
});
export type VoiceEstimateOutput = z.infer<typeof VoiceEstimateOutputSchema>;

