// src/index.ts
import { onCall } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import { auth } from 'firebase-admin'; // Assuming firebase-admin is initialized elsewhere
import { HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';

// Import Genkit flows (Adjust paths as needed)
import { projectReportFlow } from '@/ai/flows/project-report.flow';
import { materialCostFlow } from '@/ai/flows/material-estimate.flow';

// Import auth utilities (Adjust paths as needed)
import { validateUser, projectAuthPolicy } from '@/lib/auth'; // Assuming these exist

// Configure global options
setGlobalOptions({
  region: 'us-central1',
  timeoutSeconds: 60,
  memory: '1GiB'
});

// Zod schema for project-related input (used by both functions for now)
const ProjectInputSchema = z.object({
  projectId: z.string().min(1, "Project ID cannot be empty.")
});

// Project Report Function
export const generateProjectReport = onCall({
  cors: true, // Enable CORS if called from a different origin than your functions
  invoker: 'public' // Allows invocation without Firebase Auth token *at the function level*, auth check is done inside
}, async (request) => {
  try {
    // Authentication & User Validation
    if (!request.auth?.token) {
        throw new HttpsError('unauthenticated', 'User must be authenticated.');
    }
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
    const report = await projectReportFlow({ projectId: params.projectId }); // Pass object matching flow input schema

    return { data: report }; // Return data structured

  } catch (error) {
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
  cors: true,
  invoker: 'public'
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

    // Authorization
    if (!(await projectAuthPolicy(params.projectId, user.uid))) {
      throw new HttpsError('permission-denied', 'Unauthorized project access');
    }

    // Execute streaming flow
    // IMPORTANT: Returning a stream directly via onCall is not supported.
    // The client will receive the initial response, not the streamed chunks.
    // This setup *runs* the flow but doesn't stream back to the client via this function.
    // You'd typically use WebSockets or Server-Sent Events for real-time streaming.
    // For now, this will invoke the flow, which might write results elsewhere (e.g., Firestore).
    console.log(`[estimateMaterialCosts] Request validated for user ${user.uid}, project ${params.projectId}. Executing streaming flow...`);
    // Assuming materialCostFlow takes projectId string directly based on previous examples
    const result = await materialCostFlow(params.projectId);
    console.log(`[estimateMaterialCosts] Streaming flow execution finished with status: ${result.status}`);

    // Return a success indicator, not the stream itself.
    return { data: { message: "Cost estimation flow initiated successfully.", status: result.status } };

  } catch (error) {
    console.error("[estimateMaterialCosts] Error:", error);
    if (error instanceof HttpsError) throw error;
    if (error instanceof z.ZodError) {
      throw new HttpsError('invalid-argument', 'Invalid input provided.', { validationErrors: error.errors });
    }
    throw new HttpsError('internal', 'Cost estimation failed.', { originalError: error instanceof Error ? error.message : String(error) });
  }
});

    