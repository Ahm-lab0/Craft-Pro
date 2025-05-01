'use server';
/**
 * @fileOverview Defines the Genkit flow for transcribing voice audio to text.
 *
 * - processVoiceEstimateFlow - The main Genkit flow function for transcription.
 * - VoiceEstimateInputSchema - Zod schema for the flow's input (audio buffer).
 * - VoiceEstimateOutputSchema - Zod schema for the flow's output (transcribed text).
 */

import { z } from 'zod';
import { ai } from '@/ai/ai-instance'; // Use the central AI instance configured with OpenAI
import type { GenkitError } from '@genkit-ai/core'; // Import GenkitError for better error handling

// Input Schema: Expecting a Buffer containing the audio data
export const VoiceEstimateInputSchema = z.object({
    // Assuming the API route provides a raw Buffer
    // If it's base64, change this to z.string() and handle decoding in the flow
    audioBuffer: z.instanceof(Buffer).describe('The audio data as a Buffer.'),
    // MIME type is important for transcription models
    mimeType: z.string().default('audio/webm').describe('The MIME type of the audio (e.g., audio/webm, audio/mp3).'),
});
export type VoiceEstimateInput = z.infer<typeof VoiceEstimateInputSchema>;

// Output Schema: Expecting an object with the transcribed text
export const VoiceEstimateOutputSchema = z.object({
    transcribed: z.string().describe('The transcribed text from the audio.'),
});
export type VoiceEstimateOutput = z.infer<typeof VoiceEstimateOutputSchema>;


// Define the Genkit flow using the central AI instance
export const processVoiceEstimateFlow = ai.defineFlow<
    typeof VoiceEstimateInputSchema,
    typeof VoiceEstimateOutputSchema
>(
    {
        name: 'processVoiceEstimateFlow', // Keep the user's desired name
        inputSchema: VoiceEstimateInputSchema,
        outputSchema: VoiceEstimateOutputSchema,
        // Add description for clarity
        description: 'Transcribes audio input (Buffer) to text using the configured AI model (e.g., OpenAI Whisper).',
    },
    async (input) => {
        try {
            console.log(`Starting transcription for audio buffer (size: ${input.audioBuffer.length}, type: ${input.mimeType})...`);

            // Use the generic ai.transcribe method, letting Genkit route to the configured provider (OpenAI)
            const response = await ai.transcribe({
                media: {
                    content: input.audioBuffer,
                    contentType: input.mimeType, // Pass the MIME type
                },
                // Optional: Specify model if needed, otherwise uses Genkit default/config
                // model: 'openai/whisper-1',
            });

            if (!response || typeof response.text !== 'string') {
                 console.error('Transcription response invalid:', response);
                 throw new Error('Transcription service returned an invalid response.');
            }

            console.log(`Transcription successful. Text: "${response.text.substring(0, 50)}..."`);

            // Return the result matching the output schema
            return { transcribed: response.text };

        } catch (error: any) {
            console.error('Error during voice transcription flow:', error);

            // Improve error reporting
            const errorMessage = (error as GenkitError)?.message || error?.toString() || 'An unknown error occurred during transcription.';
            // Throw the error to let the caller handle it
            throw new Error(`Transcription failed: ${errorMessage}`);
        }
    }
);

// Optional wrapper (not strictly needed if called via runFlow)
// export async function transcribeAudio(input: VoiceEstimateInput): Promise<VoiceEstimateOutput> {
//     return processVoiceEstimateFlow(input);
// }
