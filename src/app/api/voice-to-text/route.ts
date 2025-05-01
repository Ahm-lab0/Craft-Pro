
// src/app/api/voice-to-text/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { runFlow } from '@genkit-ai/flow/server';
import { VoiceEstimateInputSchema, VoiceEstimateOutputSchema, type VoiceEstimateInput, type VoiceEstimateOutput, processVoiceEstimateFlow } from '@/ai/flows/process-voice-estimate'; // Adjust path as needed

export async function POST(req: NextRequest) {
  try {
    // Check if the flow function actually exists (it might be commented out)
    if (typeof processVoiceEstimateFlow !== 'function') {
        console.error("Voice-to-text API Error: processVoiceEstimateFlow is not available. OpenAI plugin might be disabled.");
        return new NextResponse(
            JSON.stringify({ error: { message: 'Voice processing service is currently unavailable.' } }),
            { status: 503, headers: { 'Content-Type': 'application/json' } } // 503 Service Unavailable
        );
    }

    const formData = await req.formData();
    const audio = formData.get('audio') as File | null;

    if (!audio) {
      console.log("Voice-to-text API: No audio file received.");
      return new NextResponse(
        JSON.stringify({ error: { message: 'No audio file found in the request.' } }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Determine the MIME type from the uploaded file, default if needed
    const mimeType = audio.type || 'audio/webm'; // Default or check common audio types
     if (!mimeType.startsWith('audio/')) {
        console.log(`Voice-to-text API: Invalid file type received: ${mimeType}`);
        return new NextResponse(
            JSON.stringify({ error: { message: `Invalid file type '${mimeType}'. Please upload an audio file.` } }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }
    console.log(`Voice-to-text API: Received audio file: ${audio.name}, type: ${mimeType}, size: ${audio.size}`);

    const buffer = Buffer.from(await audio.arrayBuffer());

    // Prepare input for the Genkit flow
    const flowInput: VoiceEstimateInput = {
      audioBuffer: buffer,
      mimeType: mimeType, // Pass the determined MIME type
    };

    // Validate input against schema before calling the flow (optional but good practice)
    try {
       VoiceEstimateInputSchema.parse(flowInput);
    } catch (validationError: any) {
        console.error("Voice-to-text API: Input validation failed:", validationError.errors);
         return new NextResponse(
            JSON.stringify({ error: { message: 'Invalid input data for transcription.', details: validationError.errors } }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    // Invoke the Genkit flow using runFlow
    console.log("Voice-to-text API: Invoking processVoiceEstimateFlow...");
    // Use the imported flow function directly for type safety if possible,
    // or fall back to runFlow by name if needed.
    // const result = await processVoiceEstimateFlow(flowInput); // Direct call
    const result = await runFlow<typeof VoiceEstimateInputSchema, typeof VoiceEstimateOutputSchema>(
        'processVoiceEstimateFlow', // Ensure this matches the 'name' in defineFlow
        flowInput
    );
     console.log("Voice-to-text API: Flow completed. Result:", result);

    // Return the transcription result
    // Ensure the response structure matches the expected { text: "..." }
    return NextResponse.json({ text: result.transcribed });

  } catch (error: any) {
      console.error("Error processing voice-to-text request:", error);
      // Check if it's a Genkit specific error for potentially more details
      const errorMessage = error.message || 'Failed to process audio.';
      const errorDetails = error.details || error.stack; // Include stack trace for debugging
      const statusCode = error.message?.includes("currently disabled") ? 503 : 500; // Use 503 if disabled

      return new NextResponse(
          JSON.stringify({
              error: {
                  message: statusCode === 503 ? 'Voice processing service is currently unavailable.' : 'Failed to process audio transcription.',
                  details: statusCode === 503 ? undefined : errorMessage // Don't expose detailed error if disabled
              }
          }),
          { status: statusCode, headers: { 'Content-Type': 'application/json' } }
      );
  }
}
