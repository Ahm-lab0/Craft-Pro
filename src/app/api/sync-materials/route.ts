// src/app/api/sync-materials/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { runMaterialSync } from '@/lib/genkit/flows/material-sync'; // Import the actual flow wrapper
import type { MaterialSyncInput } from '@/lib/genkit/flows/material-sync'; // Import types
import { z } from 'zod';
// Optional: Add authentication check if needed
// import { getAuth } from '@clerk/nextjs/server';

const RequestBodySchema = z.object({
  location: z.string().min(1, "Location is required."),
  // Add material search term if you want to allow specific searches via API
  // material: z.string().optional(),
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

    // Validate request body
    const validationResult = RequestBodySchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid request body.", details: validationResult.error.flatten() },
        { status: 400 }
      );
    }

    const { location /*, material */ } = validationResult.data;

    // Prepare input for the flow
    const flowInput: MaterialSyncInput = {
      location: location,
      // material: material, // Uncomment if material search is added
    };

    console.log(`API: Triggering material sync for location: ${location}`);
    // Call the Genkit flow (ensure runMaterialSync is correctly implemented to call the flow)
    const result = await runMaterialSync(flowInput);
    console.log(`API: Material sync flow completed with status: ${result.status}`);

    if (result.status !== 'sync_successful' && result.status !== 'completed_no_data') {
        // Propagate flow errors back to the client
        return NextResponse.json({ error: result.status || 'Sync flow failed' }, { status: 500 });
    }

    // Return success response
    return NextResponse.json({
        message: `Material sync triggered successfully for ${location}.`,
        syncedItems: result.syncedItems,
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
