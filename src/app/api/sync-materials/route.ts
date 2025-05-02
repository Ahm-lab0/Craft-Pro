// src/app/api/sync-materials/route.ts
import { NextRequest, NextResponse } from 'next/server';
// Import the NEW flow wrapper and its types
import { runSyncMaterials } from '@/lib/genkit/flows/material-sync';
import type { SyncMaterialsInput } from '@/lib/genkit/flows/material-sync';
import { z } from 'zod';
// Optional: Add authentication check if needed
// import { getAuth } from '@clerk/nextjs/server';

// Update schema to expect lat/lng
const RequestBodySchema = z.object({
  lat: z.number().describe("Latitude for material sync."),
  lng: z.number().describe("Longitude for material sync."),
});

export async function POST(req: NextRequest) {
  // --- Optional Authentication Check ---
  // const { userId } = getAuth(req);
  // if (!userId) {
  //   return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  // }
  // --- End Authentication Check ---

  try {
    const body = await req.json();

    // Validate request body against the new schema
    const validationResult = RequestBodySchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid request body. Requires 'lat' and 'lng'.", details: validationResult.error.flatten() },
        { status: 400 }
      );
    }

    const { lat, lng } = validationResult.data;

    // Prepare input for the NEW flow
    const flowInput: SyncMaterialsInput = {
      lat: lat,
      lng: lng,
    };

    console.log(`API: Triggering material sync for location: lat=${lat}, lng=${lng}`);
    // Call the NEW Genkit flow wrapper
    const result = await runSyncMaterials(flowInput);
    console.log(`API: Material sync flow completed with status: ${result.status}`);

    if (result.status !== 'sync_successful' && result.status !== 'completed_no_data') {
        // Propagate flow errors back to the client
        return NextResponse.json({ error: result.status || 'Sync flow failed' }, { status: 500 });
    }

    // Return success response based on the new flow's output
    return NextResponse.json({
        message: `Material sync triggered successfully for location (${lat}, ${lng}).`,
        syncedCountries: result.syncedCountries, // Updated output field name
        status: result.status,
    });

  } catch (error: any) {
    console.error("API Error (sync-materials):", error);
    // Handle JSON parsing errors or other unexpected errors
    const message = error instanceof SyntaxError ? "Invalid JSON format." : "An internal server error occurred.";
    return NextResponse.json(
      { error: message, details: error.message },
      { status: 500 }
    );
  }
}
