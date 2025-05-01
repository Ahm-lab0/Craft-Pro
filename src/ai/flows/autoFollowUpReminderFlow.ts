'use server';
/**
 * @fileOverview Defines a Genkit flow to send follow-up reminders for pending estimates.
 *
 * - autoFollowUpReminderFlow - The main Genkit flow function.
 * - AutoFollowUpReminderInput - Input schema (currently empty).
 * - AutoFollowUpReminderOutput - Output schema detailing reminders sent.
 */

import { ai } from '@/ai/ai-instance';
import { z } from 'zod';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
// Assuming sendEmail utility exists and works server-side
import { sendEmail } from '@/lib/utils/email';

// Define input schema (empty for now, might add filtering options later)
const AutoFollowUpReminderInputSchema = z.object({}).describe("Input for the reminder flow (currently empty).");
export type AutoFollowUpReminderInput = z.infer<typeof AutoFollowUpReminderInputSchema>;

// Define output schema
const AutoFollowUpReminderOutputSchema = z.object({
    status: z.string().describe("Completion status of the flow."),
    remindersSent: z.number().int().describe("Number of reminder emails successfully sent."),
    errorsEncountered: z.number().int().describe("Number of errors encountered during processing.")
}).describe("Result of the reminder flow execution.");
export type AutoFollowUpReminderOutput = z.infer<typeof AutoFollowUpReminderOutputSchema>;


// Internal flow definition
const autoFollowUpReminderInternalFlow = ai.defineFlow<
    typeof AutoFollowUpReminderInputSchema,
    typeof AutoFollowUpReminderOutputSchema
>(
    {
        name: 'autoFollowUpReminderFlow', // Name used by runFlow
        inputSchema: AutoFollowUpReminderInputSchema,
        outputSchema: AutoFollowUpReminderOutputSchema,
        description: "Scans for 'sent' estimates older than 3 days and sends email reminders.",
    },
    async (input) => {
        console.log('[Reminder Flow] Starting...');
        let remindersSentCount = 0;
        let errorsCount = 0;

        try {
            const adminApp = getFirebaseAdminApp();
            const db = getFirestore(adminApp);

            const now = Timestamp.now();
            // Calculate cutoff time: 3 days ago
            const cutoff = Timestamp.fromMillis(now.toMillis() - 3 * 24 * 60 * 60 * 1000);

            console.log(`[Reminder Flow] Querying for estimates with status 'sent' and createdAt <= ${cutoff.toDate().toISOString()}`);

            // Query across all users' estimates collection group
            // Status 'sent' is used based on the current EstimateCard logic
            const pendingEstimates = await db.collectionGroup('estimates')
                .where('status', '==', 'sent') // Use 'sent' status as per EstimateCard logic
                .where('createdAt', '<=', cutoff)
                .get();

            console.log(`[Reminder Flow] Found ${pendingEstimates.size} potential estimates for reminders.`);

            for (const doc of pendingEstimates.docs) {
                const data = doc.data();
                const estimateId = doc.id;
                const userId = doc.ref.parent.parent?.id; // Extract userId

                // Basic validation
                if (!userId || !data.clientEmail || !data.clientName) {
                     console.warn(`[Reminder Flow] Skipping estimate ${estimateId} (User: ${userId || 'unknown'}) due to missing data (userId, clientEmail, or clientName).`);
                     errorsCount++;
                     continue;
                }

                // Check if a reminder was already sent recently (e.g., within the last 3 days to avoid spam)
                // Use a specific field like 'lastReminderSent' if you add one.
                if (data.lastReminderSent && data.lastReminderSent instanceof Timestamp && data.lastReminderSent.toMillis() >= cutoff.toMillis()) {
                    console.log(`[Reminder Flow] Skipping estimate ${estimateId} (User: ${userId}). Reminder already sent recently.`);
                    continue;
                }

                console.log(`[Reminder Flow] Preparing to send reminder for estimate ${estimateId} (User: ${userId}) to ${data.clientEmail}...`);

                // --- Trigger email logic here ---
                try {
                    const subject = `Reminder: Your Estimate from QuoteCraft Pro (ID: ${estimateId})`;
                    const body = `Hi ${data.clientName || 'Valued Client'},\n\nThis is a friendly reminder regarding the estimate we sent you on ${data.createdAt?.toDate().toLocaleDateString() || 'a recent date'}.\n\nPlease let us know if you have any questions or would like to proceed.\n\nBest regards,\nThe QuoteCraft Pro Team`;

                    await sendEmail(data.clientEmail, { subject, body });
                    console.log(`[Reminder Flow] Reminder email sent successfully to ${data.clientEmail} for estimate ${estimateId}.`);

                    // Update the estimate document to mark reminder sent time
                    await doc.ref.update({ lastReminderSent: now });
                    remindersSentCount++;
                    console.log(`[Reminder Flow] Updated lastReminderSent for estimate ${estimateId}.`);

                } catch (emailError: any) {
                     console.error(`[Reminder Flow] Failed to send email or update Firestore for estimate ${estimateId} (User: ${userId}):`, emailError);
                     errorsCount++;
                     // Decide if you want to stop the whole flow on one error or continue
                }
            }

            console.log(`[Reminder Flow] Finished processing. Sent: ${remindersSentCount}, Errors/Skipped: ${errorsCount}.`);
            return { status: 'done', remindersSent: remindersSentCount, errorsEncountered: errorsCount };

        } catch (error: any) {
            console.error('[Reminder Flow] Unhandled error during flow execution:', error);
            // Ensure the output matches the schema even on top-level failure
            return { status: 'failed', remindersSent: remindersSentCount, errorsEncountered: errorsCount + 1 };
        }
    }
);

/**
 * Exported async function wrapper for the autoFollowUpReminderFlow.
 * This allows calling the flow using standard server action patterns if needed,
 * or directly scheduling the flow execution.
 */
export async function runAutoFollowUpReminder(input: AutoFollowUpReminderInput): Promise<AutoFollowUpReminderOutput> {
    // Call the internal flow definition
    return autoFollowUpReminderInternalFlow(input);
}
