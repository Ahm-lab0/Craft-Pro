// src/app/api/voice-to-text/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { runFlow } from '@genkit-ai/flow/server'; // Import runFlow for server-side invocation
// Import input/output schemas and types for type safety with runFlow
import { VoiceEstimateInputSchema, VoiceEstimateOutputSchema, type VoiceEstimateInput, type VoiceEstimateOutput } from '@/ai/flows/process-voice-estimate';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audio = formData.get('audio') as File | null; // Get the file, can be null

    if (!audio) {
      return new NextResponse(
        JSON.stringify({ error: 'No audio file found in the request.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Determine the MIME type from the uploaded file
    const mimeType = audio.type || 'audio/webm'; // Default to webm if not provided
    if (!mimeType.startsWith('audio/')) {
        return new NextResponse(
            JSON.stringify({ error: `Invalid file type '${mimeType}'. Please upload an audio file.` }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }
    console.log(`Received audio file: ${audio.name}, type: ${mimeType}, size: ${audio.size}`);


    const buffer = Buffer.from(await audio.arrayBuffer());

    // Prepare input for the flow, matching VoiceEstimateInputSchema
    const flowInput: VoiceEstimateInput = {
      audioBuffer: buffer,
      mimeType: mimeType, // Pass the determined MIME type
    };

    // Invoke the Genkit flow by its registered name using runFlow
    // Provide schemas for type safety
    const result = await runFlow<typeof VoiceEstimateInputSchema, typeof VoiceEstimateOutputSchema>(
        'processVoiceEstimateFlow', // The 'name' defined in ai.defineFlow
        flowInput // Pass input matching the flow's input schema
    );

    // Return the transcription result
    return NextResponse.json({ text: result.transcribed });

  } catch (error: any) {
      console.error("Error processing voice-to-text request:", error);
      // Return a generic server error response
      return new NextResponse(
          JSON.stringify({ error: 'Failed to process audio.', details: error.message }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
  }
}
