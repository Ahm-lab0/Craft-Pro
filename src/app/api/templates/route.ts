// src/app/api/templates/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getTemplateForJobType } from '@/lib/genkit/templates';
import { z } from 'zod';

// Input schema for validation
const RequestSchema = z.object({
  jobType: z.string().min(1, "Job type cannot be empty."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Validate request body
    const validationResult = RequestSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid request body.", details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const { jobType } = validationResult.data;

    // Get items from the template library
    const items = getTemplateForJobType(jobType);

    // Return the suggested items
    return NextResponse.json({ items });

  } catch (error: any) {
    console.error("Error fetching templates:", error);
    // Handle JSON parsing errors or other unexpected errors
    const message = error instanceof SyntaxError ? "Invalid JSON format." : "An internal server error occurred.";
    return NextResponse.json(
      { error: message, details: error.message },
      { status: 500 }
    );
  }
}
