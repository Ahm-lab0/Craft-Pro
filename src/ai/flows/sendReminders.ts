
'use server';
/**
 * @fileOverview Defines a Genkit flow to check for upcoming project deadlines
 * and overdue invoices, creating notification documents in Firestore.
 *
 * - sendRemindersFlow - The main Genkit flow function.
 * - SendRemindersOutputSchema - Output schema detailing reminders created.
 */

import { ai } from '@/ai/ai-instance'; // Assuming central AI instance
import { z } from 'zod';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore'; // Import Admin Firestore components

// --- Define Output Schema ---
const SendRemindersOutputSchema = z.object({
    status: z.string().describe("Completion status of the flow."),
    remindersCreated: z.number().int().describe("Number of notification documents created."),
});
// Export output type
export type SendRemindersOutput = z.infer<typeof SendRemindersOutputSchema>;


// --- Internal Flow Definition ---
// This flow doesn't take input, so we can use z.void() or z.object({})
const sendRemindersInternalFlow = ai.defineFlow<
    void, // No specific input needed for this scheduled flow
    typeof SendRemindersOutputSchema
>(
    {
        name: 'sendRemindersFlow', // Renamed flow name
        // inputSchema: z.void(), // Explicitly define no input
        outputSchema: SendRemindersOutputSchema,
        description: "Scans projects for upcoming deadlines and invoices for overdue payments, creating notifications.",
    },
    async () => {
        console.log('[Reminders Flow] Starting reminder generation...');

        try {
            const adminApp = getFirebaseAdminApp();
            const db = getFirestore(adminApp);
            const now = Timestamp.now(); // Use Firestore Timestamp
            const next24h = Timestamp.fromMillis(now.toMillis() + 24 * 60 * 60 * 1000);

            // --- 1. Query for Projects with Upcoming Deadlines ---
            // Assuming projects collection stores project details directly
            console.log(`[Reminders Flow] Querying projects with dueDate between now and ${next24h.toDate().toISOString()}`);
            const projectsRef = db.collection('projects'); // Adjust if projects are nested
            const projectsSnap = await projectsRef
                // Ensure 'dueDate' exists and is a Timestamp
                .where('dueDate', '>', now)
                .where('dueDate', '<=', next24h)
                // Optionally filter out completed projects if status exists
                // .where('status', '!=', 'closed')
                .get();
            console.log(`[Reminders Flow] Found ${projectsSnap.size} projects with upcoming deadlines.`);


            // --- 2. Query for Overdue Invoices ---
            // Assuming invoices collection stores invoice details directly
            console.log(`[Reminders Flow] Querying invoices with status 'unpaid' and dueDate <= ${now.toDate().toISOString()}`);
            const invoicesRef = db.collection('invoices'); // Adjust if invoices are nested
            const invoicesSnap = await invoicesRef
                // Ensure 'status' and 'dueDate' fields exist and are correctly typed
                .where('status', '==', 'unpaid') // Or 'sent', 'overdue' depending on your status values
                .where('dueDate', '<=', now)
                .get();
            console.log(`[Reminders Flow] Found ${invoicesSnap.size} overdue invoices.`);


            // --- 3. Create Notifications ---
            const notificationsRef = db.collection('notifications'); // Target collection for notifications
            const batch = db.batch();
            let remindersCount = 0;

            // Process project deadlines
            projectsSnap.forEach(doc => {
                const projectData = doc.data();
                // Validate required fields for notification
                if (!projectData.userId || !projectData.name || !projectData.dueDate) {
                    console.warn(`[Reminders Flow] Skipping project ${doc.id} due to missing userId, name, or dueDate.`);
                    return;
                }
                // Ensure dueDate is a Firestore Timestamp
                if (!(projectData.dueDate instanceof Timestamp)) {
                   console.warn(`[Reminders Flow] Skipping project ${doc.id} due to invalid dueDate type.`);
                   return;
                }


                const notificationDocRef = notificationsRef.doc(); // Auto-generate ID
                batch.set(notificationDocRef, {
                    userId: projectData.userId, // User associated with the project
                    type: 'reminder',
                    title: 'Project Deadline Approaching',
                    body: `Your project "${projectData.name}" is due on ${projectData.dueDate.toDate().toLocaleDateString()}.`,
                    read: false,
                    link: `/projects/${doc.id}`, // Optional deep link to the project
                    createdAt: FieldValue.serverTimestamp(), // Use server timestamp
                    scheduledAt: projectData.dueDate, // Store the deadline itself
                });
                remindersCount++;
                 console.log(`[Reminders Flow] Creating project deadline notification for project ${doc.id}, user ${projectData.userId}`);
            });

            // Process overdue invoices
            invoicesSnap.forEach(doc => {
                const invoiceData = doc.data();
                 // Validate required fields for notification
                if (!invoiceData.userId || !invoiceData.dueDate) {
                    console.warn(`[Reminders Flow] Skipping invoice ${doc.id} due to missing userId or dueDate.`);
                    return;
                }
                 // Ensure dueDate is a Firestore Timestamp
                if (!(invoiceData.dueDate instanceof Timestamp)) {
                   console.warn(`[Reminders Flow] Skipping invoice ${doc.id} due to invalid dueDate type.`);
                   return;
                }

                 const notificationDocRef = notificationsRef.doc(); // Auto-generate ID
                batch.set(notificationDocRef, {
                    userId: invoiceData.userId, // User associated with the invoice
                    type: 'reminder', // Or 'alert' if preferred for overdue
                    title: 'Invoice Overdue',
                    body: `Invoice #${doc.id} (due ${invoiceData.dueDate.toDate().toLocaleDateString()}) is overdue.`,
                    read: false,
                    link: `/invoices/${doc.id}`, // Optional deep link to the invoice
                    createdAt: FieldValue.serverTimestamp(), // Use server timestamp
                    scheduledAt: invoiceData.dueDate, // Store the due date
                });
                remindersCount++;
                 console.log(`[Reminders Flow] Creating overdue invoice notification for invoice ${doc.id}, user ${invoiceData.userId}`);
            });

            // Commit the batch if there are reminders to create
            if (remindersCount > 0) {
                await batch.commit();
                console.log(`[Reminders Flow] Successfully committed ${remindersCount} notification documents.`);
            } else {
                 console.log('[Reminders Flow] No reminders needed to be created.');
            }

            return { status: 'success', remindersCreated: remindersCount };

        } catch (error: any) {
            console.error('[Reminders Flow] Error during reminder generation:', error);
            // Return error status, ensuring all fields exist in the output schema
             return {
                status: `error: ${error.message || 'Unknown error'}`,
                remindersCreated: 0
            };
        }
    }
);


/**
 * Exported async function wrapper for the sendRemindersFlow.
 * Use this function to invoke the flow (e.g., from a scheduler).
 */
export async function sendReminders(): Promise<SendRemindersOutput> {
    // The flow takes no input, so call with undefined or empty object {} if needed
    return sendRemindersInternalFlow();
}

// --- Scheduling Note ---
// This flow should be triggered by a scheduler (like Cloud Scheduler or a cron job)
// running periodically (e.g., once daily). The scheduler would call an endpoint
// or a Cloud Function that invokes the `sendReminders()` function.

    
