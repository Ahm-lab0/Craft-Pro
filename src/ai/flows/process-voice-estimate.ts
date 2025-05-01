'use server';
/**
 * @fileOverview Defines the Genkit flow for transcribing voice audio to text using OpenAI Whisper.
 * NOTE: This flow is currently DISABLED because the '@genkit-ai/openai' package could not be installed.
 *
 * - processVoiceEstimateFlow - The main Genkit flow function for transcription.
 * - VoiceEstimateInputSchema - Zod schema for the flow's input (audio buffer and mimeType).
 * - VoiceEstimateOutputSchema - Zod schema for the flow's output (transcribed text).
 */

import { z } from 'zod';
// import { ai } from '@/ai/ai-instance'; // AI instance needed if re-enabled
// import type { GenkitError } from '@genkit-ai/core'; // Import GenkitError for better error handling

// Input Schema: Expecting a Buffer containing the audio data and its MIME type
export const VoiceEstimateInputSchema = z.object({
    audioBuffer: z.instanceof(Buffer).describe('The audio data as a Buffer.'),
    mimeType: z.string().default('audio/webm').describe('The MIME type of the audio (e.g., audio/webm, audio/mp3, audio/wav).'),
});
export type VoiceEstimateInput = z.infer<typeof VoiceEstimateInputSchema>;

// Output Schema: Expecting an object with the transcribed text
export const VoiceEstimateOutputSchema = z.object({
    transcribed: z.string().describe('The transcribed text from the audio.'),
});
export type VoiceEstimateOutput = z.infer<typeof VoiceEstimateOutputSchema>;


// Define the Genkit flow using the central AI instance
// --- FLOW DISABLED ---
// The '@genkit-ai/openai' package is required for transcription but could not be installed.
// Uncomment the following code and resolve the dependency issue to re-enable voice input.
/*
export const processVoiceEstimateFlow = ai.defineFlow<
    typeof VoiceEstimateInputSchema,
    typeof VoiceEstimateOutputSchema
>(
    {
        name: 'processVoiceEstimateFlow', // Critical: Name used by runFlow
        inputSchema: VoiceEstimateInputSchema,
        outputSchema: VoiceEstimateOutputSchema,
        description: 'Transcribes audio input to text using the configured AI model (requires OpenAI Whisper).',
    },
    async (input) => {
        if (!process.env.OPENAI_API_KEY) {
            console.error("Transcription Error: OPENAI_API_KEY environment variable is not set.");
            throw new Error("OpenAI API key is missing. Cannot perform transcription.");
        }
        try {
            console.log(`[Voice Flow] Starting transcription for audio buffer (size: ${input.audioBuffer.length}, type: ${input.mimeType})...`);

            // Use the generic ai.transcribe method. Genkit routes this to the
            // configured provider capable of transcription (OpenAI in this case).
            const response = await ai.transcribe({
                // You might need to specify the model explicitly if multiple providers support transcription
                // model: openai('whisper-1'), // Example using the imported 'openai' plugin object
                media: {
                    content: input.audioBuffer,
                    contentType: input.mimeType, // Pass the MIME type
                },
                // Optional config specific to the model (e.g., language hints for Whisper)
                // config: {
                //   language: 'en',
                // }
            });

            if (!response || typeof response.text !== 'string') {
                 console.error('[Voice Flow] Transcription response invalid or missing text:', response);
                 throw new Error('Transcription service returned an invalid response.');
            }

            // Trim whitespace from the result
            const transcribedText = response.text.trim();

            console.log(`[Voice Flow] Transcription successful. Text: "${transcribedText.substring(0, 50)}..."`);

            // Return the result matching the output schema
            return { transcribed: transcribedText };

        } catch (error: any) {
            console.error('[Voice Flow] Error during voice transcription flow:', error);

            // Improve error reporting
            const errorMessage = (error as GenkitError)?.message || error?.toString() || 'An unknown error occurred during transcription.';
            // Throw the error to let the API route handler catch it and return a 500 response
            throw new Error(`Transcription failed: ${errorMessage}`);
        }
    }
);
*/

// Placeholder function to return an error message if the flow is called while disabled
export async function processVoiceEstimateFlow(input: VoiceEstimateInput): Promise<VoiceEstimateOutput> {
    console.error("processVoiceEstimateFlow called while disabled due to missing '@genkit-ai/openai' package.");
    throw new Error("Voice processing is currently disabled. The required AI package is missing.");
}
