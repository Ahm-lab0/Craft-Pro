
// src/app/api/voice-to-text/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { runFlow } from '@genkit-ai/flow/server';
// Import the actual flow and its input/output schemas/types from the correct location
import { processVoiceEstimateFlow } from '@/ai/flows/process-voice-estimate';
import { VoiceEstimateInputSchema, VoiceEstimateOutputSchema, type VoiceEstimateInput, type VoiceEstimateOutput } from '@/types/voice-types';
// Import Firebase Admin SDK to verify user token
import { getFirebaseAdminApp } from '@/lib/firebase/server';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

export async function POST(req: NextRequest) {
  try {
    // --- Authentication Check ---
    const authorization = req.headers.get('Authorization');
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return new NextResponse(
        JSON.stringify({ error: { message: 'Unauthorized: Missing or invalid Authorization header.' } }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }
    const token = authorization.split('Bearer ')[1];
    let userId: string;
    try {
       const adminApp = getFirebaseAdminApp();
       const decodedToken = await getAdminAuth(adminApp).verifyIdToken(token);
       userId = decodedToken.uid;
       console.log(`Voice-to-text API: Authenticated user ${userId}`);
    } catch (authError: any) {
       console.error("Voice-to-text API: Authentication error:", authError);
       return new NextResponse(
         JSON.stringify({ error: { message: `Authentication failed: ${authError.message}` } }),
         { status: 401, headers: { 'Content-Type': 'application/json' } }
       );
    }
    // --- End Authentication Check ---

    // Check if the flow function actually exists
    if (typeof processVoiceEstimateFlow !== 'function') {
        console.error("Voice-to-text API Error: processVoiceEstimateFlow is not available.");
        return new NextResponse(
            JSON.stringify({ error: { message: 'Voice processing service function is unavailable.' } }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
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

    const mimeType = audio.type || 'audio/webm';
     if (!mimeType.startsWith('audio/')) {
        console.log(`Voice-to-text API: Invalid file type received: ${mimeType}`);
        return new NextResponse(
            JSON.stringify({ error: { message: `Invalid file type '${mimeType}'. Please upload an audio file.` } }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }
    console.log(`Voice-to-text API: Received audio file: ${audio.name}, type: ${mimeType}, size: ${audio.size}`);

    const buffer = Buffer.from(await audio.arrayBuffer());

    // Prepare input for the Genkit flow including the authenticated userId
    const flowInput: VoiceEstimateInput = {
      audioBuffer: buffer,
      mimeType: mimeType,
      userId: userId, // Pass the authenticated user ID
    };

    // Validate input using the imported schema
    try {
       VoiceEstimateInputSchema.parse(flowInput);
    } catch (validationError: any) {
        console.error("Voice-to-text API: Input validation failed:", validationError.errors);
         return new NextResponse(
            JSON.stringify({ error: { message: 'Invalid input data for processing.', details: validationError.errors } }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    // Invoke the Genkit flow using runFlow with the correct flow name
    console.log("Voice-to-text API: Invoking processVoiceEstimateFlow...");
    // Pass the correct input/output types to runFlow
    const result: VoiceEstimateOutput = await runFlow<typeof VoiceEstimateInputSchema, typeof VoiceEstimateOutputSchema>(
        'processVoiceEstimateFlow', // Use the actual name defined in the flow
        flowInput
    );
    console.log("Voice-to-text API: Flow completed. Result:", result);

    // Check if the flow itself returned an error
    if (result.error) {
        console.error("Voice-to-text API: Flow returned an error:", result.error);
        const statusCode = result.error.includes("disabled") || result.error.includes("missing") ? 503 : 500;
        return new NextResponse(
            JSON.stringify({ error: { message: result.error } }),
            { status: statusCode, headers: { 'Content-Type': 'application/json' } }
        );
    }

    // Return the structured items { items: [...], error: null }
    return NextResponse.json(result);

  } catch (error: any) {
      console.error("Error processing voice-to-text request:", error);
      const errorMessage = error.message || 'Failed to process audio.';
      const statusCode = error.message?.includes("currently unavailable") ? 503 : 500;

      return new NextResponse(
          JSON.stringify({
              error: {
                  message: 'Failed to process voice input.',
                  details: errorMessage
              }
          }),
          { status: statusCode, headers: { 'Content-Type': 'application/json' } }
      );
  }
}
