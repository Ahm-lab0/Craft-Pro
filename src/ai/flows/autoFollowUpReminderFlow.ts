
'use server';
/**
 * @fileOverview Defines a Genkit flow to send follow-up reminders for pending estimates, respecting user opt-out settings.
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
    errorsEncountered: z.number().int().describe("Number of errors encountered during processing."),
    skippedOptOut: z.number().int().describe("Number of reminders skipped due to user opt-out."),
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
        description: "Scans for 'sent' estimates older than 3 days and sends email reminders, respecting opt-out.",
    },
    async (input) => {
        console.log('[Reminder Flow] Starting...');
        let remindersSentCount = 0;
        let errorsCount = 0;
        let skippedOptOutCount = 0;

        try {
            const adminApp = getFirebaseAdminApp();
            const db = getFirestore(adminApp);

            const now = Timestamp.now();
            // Calculate cutoff time: 3 days ago
            const cutoff = Timestamp.fromMillis(now.toMillis() - 3 * 24 * 60 * 60 * 1000);

            console.log(`[Reminder Flow] Querying for estimates with status 'sent' and createdAt <= ${cutoff.toDate().toISOString()}`);

            // Query across all users' estimates collection group
            const pendingEstimates = await db.collectionGroup('estimates')
                .where('status', '==', 'sent') // Use 'sent' status
                .where('createdAt', '<=', cutoff)
                .get();

            console.log(`[Reminder Flow] Found ${pendingEstimates.size} potential estimates for reminders.`);

            for (const doc of pendingEstimates.docs) {
                const data = doc.data();
                const estimateId = doc.id;
                // IMPORTANT: Assuming the userId is stored within the estimate document itself
                // Adjust 'userId' field name if it's different in your 'estimates' documents
                const userId = data.userId;

                // Basic validation
                if (!userId || !data.clientEmail || !data.clientName) {
                     console.warn(`[Reminder Flow] Skipping estimate ${estimateId} (User: ${userId || 'unknown'}) due to missing data (userId, clientEmail, or clientName).`);
                     errorsCount++;
                     continue;
                }

                // Fetch user settings to check for opt-out
                 let settingsData: FirebaseFirestore.DocumentData | null | undefined = null;
                 try {
                      const settingsRef = db.collection('users').doc(userId).collection('settings').doc('preferences'); // Example path
                      // Or if settings are on user doc: const settingsRef = db.collection('users').doc(userId);
                      const settingsSnap = await settingsRef.get();
                      settingsData = settingsSnap.exists ? settingsSnap.data() : {};
                 } catch (settingsError: any) {
                     console.error(`[Reminder Flow] Failed to fetch settings for user ${userId}:`, settingsError);
                     // Decide how to handle: skip reminder or proceed without check? Skipping is safer.
                     errorsCount++;
                     continue;
                 }

                 // Check for opt-out flag (adjust field name if different)
                 if (settingsData?.autoRemindersOptOut === true) {
                     console.log(`[Reminder Flow] Skipping estimate ${estimateId} for user ${userId} due to autoRemindersOptOut setting.`);
                     skippedOptOutCount++;
                     continue;
                 }

                // Check if a reminder was already sent recently
                if (data.lastReminderSent && data.lastReminderSent instanceof Timestamp && data.lastReminderSent.toMillis() >= cutoff.toMillis()) {
                    console.log(`[Reminder Flow] Skipping estimate ${estimateId} (User: ${userId}). Reminder already sent recently.`);
                    continue;
                }

                console.log(`[Reminder Flow] Preparing to send reminder for estimate ${estimateId} (User: ${userId}) to ${data.clientEmail}...`);

                // --- Trigger email logic here ---
                try {
                    const subject = `Reminder: Your Estimate from Craft Pro (ID: ${estimateId})`; // Updated App Name
                    const body = `Hi ${data.clientName || 'Valued Client'},\n\nThis is a friendly reminder regarding the estimate we sent you on ${data.createdAt?.toDate().toLocaleDateString() || 'a recent date'}.\n\nPlease let us know if you have any questions or would like to proceed.\n\nBest regards,\nThe Craft Pro Team`; // Updated App Name

                    await sendEmail(data.clientEmail, { subject, body });
                    console.log(`[Reminder Flow] Reminder email sent successfully to ${data.clientEmail} for estimate ${estimateId}.`);

                    // Update the estimate document to mark reminder sent time
                    await doc.ref.update({ lastReminderSent: now });
                    remindersSentCount++;
                    console.log(`[Reminder Flow] Updated lastReminderSent for estimate ${estimateId}.`);

                } catch (emailError: any) {
                     console.error(`[Reminder Flow] Failed to send email or update Firestore for estimate ${estimateId} (User: ${userId}):`, emailError);
                     errorsCount++;
                }
            }

            console.log(`[Reminder Flow] Finished processing. Sent: ${remindersSentCount}, Errors/Skipped: ${errorsCount}, Opt-Out Skips: ${skippedOptOutCount}.`);
            return { status: 'done', remindersSent: remindersSentCount, errorsEncountered: errorsCount, skippedOptOut: skippedOptOutCount };

        } catch (error: any) {
            console.error('[Reminder Flow] Unhandled error during flow execution:', error);
            // Ensure the output matches the schema even on top-level failure
             return { status: 'failed', remindersSent: remindersSentCount, errorsEncountered: errorsCount + 1, skippedOptOut: skippedOptOutCount };
        }
    }
);

/**
 * Exported async function wrapper for the autoFollowUpReminderFlow.
 */
export async function runAutoFollowUpReminder(input: AutoFollowUpReminderInput): Promise<AutoFollowUpReminderOutput> {
    // Call the internal flow definition
    return autoFollowUpReminderInternalFlow(input);
}

