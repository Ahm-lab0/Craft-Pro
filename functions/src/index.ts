// src/index.ts
import { onCall } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import { auth as adminAuth } from 'firebase-admin'; // Import admin auth if not already imported
import { HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';

// Import Genkit flows (Adjust paths as needed)
import { projectReportFlow } from '@/ai/flows/project-report.flow';
import { materialCostFlow } from '@/ai/flows/material-estimate.flow';

// Import auth utilities (Adjust paths as needed)
import { validateUser, projectAuthPolicy } from './auth'; // Adjust path if needed

// Configure global options - Align region with client service
setGlobalOptions({
  region: 'europe-west1', // Set region to match client-side AIService
  timeoutSeconds: 60,
  memory: '1GiB'
});

// Zod schema for project-related input (used by both functions for now)
const ProjectInputSchema = z.object({
  projectId: z.string().min(1, "Project ID cannot be empty.")
  // Removed _region: z.string().optional() as region is set globally
});

// Project Report Function
export const generateProjectReport = onCall({
  cors: true, // Enable CORS if needed
  // invoker: 'public' // Consider removing if auth check is robust
}, async (request) => {
  try {
    // Authentication & User Validation
    if (!request.auth?.token) {
        throw new HttpsError('unauthenticated', 'User must be authenticated.');
    }
    // Use the actual user object returned by validateUser
    const user = await validateUser(request.auth.token);
    if (!user?.uid) { // Ensure validateUser returns a valid user object or throws
        throw new HttpsError('unauthenticated', 'Invalid user token.');
    }

    // Input validation
    const params = ProjectInputSchema.parse(request.data);

    // Authorization
    if (!(await projectAuthPolicy(params.projectId, user.uid))) {
      throw new HttpsError('permission-denied', 'Unauthorized project access');
    }

    // Execute Genkit flow
    console.log(`[generateProjectReport] Request validated for user ${user.uid}, project ${params.projectId}. Executing flow...`);
    // Pass object matching flow input schema
    const report = await projectReportFlow({ projectId: params.projectId });

    // Return data structured { data: ... } for consistency with Angular service expectation
    return { data: report };

  } catch (error: any) { // Catch any error type
    console.error("[generateProjectReport] Error:", error); // Log the error server-side
    if (error instanceof HttpsError) throw error; // Re-throw specific HTTPS errors
    if (error instanceof z.ZodError) {
      // Provide specific validation errors back to the client if desired
      throw new HttpsError('invalid-argument', 'Invalid input provided.', { validationErrors: error.errors });
    }
    // Throw a generic internal error for other issues
    throw new HttpsError('internal', 'Report generation failed.', { originalError: error instanceof Error ? error.message : String(error) });
  }
});

// Material Cost Estimation Function
export const estimateMaterialCosts = onCall({
  cors: true, // Enable CORS if needed
  // invoker: 'public' // Consider removing if auth check is robust
}, async (request) => {
  try {
    // Authentication & User Validation
    if (!request.auth?.token) {
        throw new HttpsError('unauthenticated', 'User must be authenticated.');
    }
    const user = await validateUser(request.auth.token);
     if (!user?.uid) {
        throw new HttpsError('unauthenticated', 'Invalid user token.');
    }

    // Input validation (Using the same schema for now, adjust if needed)
    const params = ProjectInputSchema.parse(request.data);

    // Authorization - Ensure user can access this project's material costs
    if (!(await projectAuthPolicy(params.projectId, user.uid))) {
      throw new HttpsError('permission-denied', 'Unauthorized project access');
    }

    // Execute streaming flow
    // IMPORTANT: Returning a stream directly via onCall is not supported.
    // This function likely returns the complete result from the Genkit flow.
    // Adjust the client-side expectation if the flow doesn't stream back.
    console.log(`[estimateMaterialCosts] Request validated for user ${user.uid}, project ${params.projectId}. Executing flow...`);
    // Assuming materialCostFlow takes projectId string directly
    // and returns the final aggregated result (not a stream).
    const result = await materialCostFlow(params.projectId);
    console.log(`[estimateMaterialCosts] Flow execution finished with status: ${result.status}`);

    // Return the result structured as { data: ... } to match Angular service expectation
    return { data: result };

  } catch (error: any) { // Catch any error type
    console.error("[estimateMaterialCosts] Error:", error);
    if (error instanceof HttpsError) throw error;
    if (error instanceof z.ZodError) {
      throw new HttpsError('invalid-argument', 'Invalid input provided.', { validationErrors: error.errors });
    }
    throw new HttpsError('internal', 'Cost estimation failed.', { originalError: error instanceof Error ? error.message : String(error) });
  }
});
