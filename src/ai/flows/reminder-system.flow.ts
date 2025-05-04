'use server';
/**
 * @fileOverview Defines a Genkit flow to generate and stream project deadline reminders.
 *
 * - deadlineReminderFlow - The main Genkit flow function.
 * - DeadlineReminderStreamSchema - Schema for the streamed output chunk.
 */

import { defineFlow } from 'genkit'; // Use correct import path
import { z } from 'zod';
import { ai } from '@/ai/ai-instance'; // Use central AI instance
import { geminiPro } from '@genkit-ai/googleai'; // Import specific model if needed
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getFirestore, Timestamp } from 'firebase-admin/firestore'; // Use admin Firestore

// Define the schema for the streamed output chunk
const DeadlineReminderStreamSchema = z.object({
  userId: z.string().describe("The ID of the user to notify."),
  message: z.string().describe("The reminder message to send."),
  projectId: z.string().describe("The ID of the project the reminder is for."),
});
// Export the stream type if needed elsewhere
export type DeadlineReminderStream = z.infer<typeof DeadlineReminderStreamSchema>;


// Define the flow
// Note: This flow streams data. The calling function (scheduler) needs to handle this stream.
// A typical scheduler might not directly consume a stream; it might trigger this flow,
// and another mechanism (e.g., a separate function listening to an event) handles the streamed output.
// For simplicity here, we'll define the flow, but the trigger needs careful implementation.
export const deadlineReminderFlow = defineFlow(
  {
    name: 'deadlineReminderFlow', // Renamed for clarity
    // This flow doesn't take specific input, it queries based on time. Use z.void() or z.object({})
    inputSchema: z.void(),
    // Output schema defines the final result, streamSchema defines chunks
    outputSchema: z.object({ status: z.string(), remindersGenerated: z.number().int() }), // Example final output
    streamSchema: DeadlineReminderStreamSchema, // Define the stream chunk schema
  },
  async (_, { stream, sendChunk }) => { // Destructure stream controls
    console.log('[Deadline Reminder Flow] Starting...');

    try {
      const adminApp = getFirebaseAdminApp();
      const db = getFirestore(adminApp);
      const now = Timestamp.now();
      // Deadline within the next 3 days (including today)
      const cutoffDate = Timestamp.fromMillis(now.toMillis() + 3 * 24 * 60 * 60 * 1000);

      console.log(`[Deadline Reminder Flow] Querying projects with dueDate between now and ${cutoffDate.toDate().toISOString()}`);
      const projectsSnap = await db.collection('projects')
        // Ensure 'dueDate' is a Timestamp and indexed appropriately
        .where('dueDate', '>=', now) // Due date is now or in the future
        .where('dueDate', '<=', cutoffDate) // Due date is within the next 3 days
        // Optionally filter out completed projects if status exists
        .where('status', '!=', 'closed')
        .get();

      console.log(`[Deadline Reminder Flow] Found ${projectsSnap.size} projects with upcoming deadlines.`);
      let remindersGenerated = 0;

      for (const doc of projectsSnap.docs) {
        const project = doc.data();
        const projectId = doc.id;

        // Basic validation
        if (!project.name || !project.dueDate || !project.userId) {
           console.warn(`[Deadline Reminder Flow] Skipping project ${projectId} due to missing name, dueDate, or userId.`);
           continue;
        }

        // Ensure dueDate is a Firestore Timestamp before accessing toDate()
        const dueDateStr = project.dueDate instanceof Timestamp
            ? project.dueDate.toDate().toLocaleDateString()
            : 'Invalid Date';

        const progressStr = typeof project.progress === 'number' ? `${project.progress}%` : 'N/A';

        // Generate reminder message using AI
        console.log(`[Deadline Reminder Flow] Generating reminder for project: ${project.name} (ID: ${projectId})`);
        const { output } = await ai.generate({ // Use output destructuring
          model: geminiPro, // Ensure this model is configured in ai-instance
          prompt: `Generate a friendly reminder message about an upcoming project deadline. Be concise and encouraging.

Project Name: ${project.name}
Due Date: ${dueDateStr}
Current Progress: ${progressStr}` // Using progress from project data if available
        });

        const reminderMessage = output?.text?.trim() || `Reminder: Project '${project.name}' is due on ${dueDateStr}.`; // Fallback message

        // Stream the reminder data
        await sendChunk({
          userId: project.userId,
          message: reminderMessage,
          projectId: projectId,
        });
        remindersGenerated++;
        console.log(`[Deadline Reminder Flow] Sent reminder chunk for project ${projectId}, user ${project.userId}`);
      }

       console.log(`[Deadline Reminder Flow] Finished generating ${remindersGenerated} reminders.`);
       return { status: 'complete', remindersGenerated }; // Final status

    } catch (error: any) {
        console.error('[Deadline Reminder Flow] Error executing flow:', error);
        // Optionally stream an error object or return error status
        // await stream.error(error); // Depending on stream interface
        // Re-throw or return error status
        // throw error;
        return { status: `error: ${error.message || 'Unknown error'}`, remindersGenerated: 0 };
    }
  }
);

// Exported wrapper function (optional, but good practice for invocation)
export async function runDeadlineReminderFlow(): Promise<void> {
    // Invoke the flow. Handling the streamed output needs to be done
    // by the calling infrastructure (e.g., Pub/Sub topic, another function).
    // This wrapper might just initiate the flow.
    console.log("Initiating deadline reminder flow...");
    // The result here would be the final output { status: '...', remindersGenerated: ... }
    const result = await deadlineReminderFlow();
    console.log("Deadline reminder flow initiation finished with status:", result.status);
    // Further processing of the *streamed* chunks happens elsewhere based on setup.
}
