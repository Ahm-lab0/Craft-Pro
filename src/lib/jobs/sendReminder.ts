
// src/lib/jobs/sendReminder.ts
'use server'; // This function uses Firebase Admin SDK and runs on the server.

import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use admin app initializer
import { getFirestore } from 'firebase-admin/firestore';
import { sendEmail } from '@/lib/utils/email'; // Import the email utility

const REMINDER_THRESHOLD_DAYS = 3; // Send reminder for estimates older than 3 days

/**
 * Scans Firestore for 'sent' estimates older than a threshold and sends reminder emails.
 * This function is intended to be triggered by a scheduler (e.g., Cloud Scheduler, cron job).
 *
 * Important: Ensure Firebase Admin SDK is initialized (typically via getFirebaseAdminApp).
 *            Requires appropriate Firestore read permissions for the service account.
 *            Relies on the sendEmail utility, which needs proper configuration.
 */
export async function sendFollowUpReminders(): Promise<void> {
  console.log(`[Job: SendReminders] Starting job at ${new Date().toISOString()}`);

  try {
    const adminApp = getFirebaseAdminApp();
    const db = getFirestore(adminApp);
    const estimatesColRef = db.collectionGroup('estimates'); // Query across all users' estimates

    // Calculate the date threshold
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - REMINDER_THRESHOLD_DAYS);

    // Query for estimates that are 'sent' and older than the threshold
    // Note: Firestore timestamp comparison requires indexing on 'status' and 'createdAt'.
    // Ensure these indexes are created in your Firebase console.
    const snapshot = await estimatesColRef
      .where('status', '==', 'sent') // Changed from 'Pending' to 'sent' based on Quote type
      .where('createdAt', '<', thresholdDate)
      .get();

    if (snapshot.empty) {
      console.log('[Job: SendReminders] No estimates found needing reminders.');
      return;
    }

    console.log(`[Job: SendReminders] Found ${snapshot.size} estimates requiring follow-up.`);

    let successCount = 0;
    let failureCount = 0;

    // Process each document found
    for (const doc of snapshot.docs) {
      const data = doc.data();
      const estimateId = doc.id;
      // Extract user ID from the document path (e.g., users/{userId}/estimates/{estimateId})
      const userId = doc.ref.parent.parent?.id; // Assumes standard path

      // Validate necessary data
      if (!data.clientEmail || !userId || !data.clientName) {
        console.warn(`[Job: SendReminders] Skipping estimate ${estimateId} (User: ${userId || 'unknown'}) due to missing clientEmail or userId.`);
        failureCount++;
        continue;
      }

      const subject = `Reminder: Your Estimate from Craft Pro`; // Updated App Name
      // Personalize the email body
      const body = `Hi ${data.clientName || 'Valued Client'},\n\nThis is a friendly reminder regarding the estimate (ID: ${estimateId}) we sent you on ${data.createdAt?.toDate().toLocaleDateString() || 'a recent date'}.\n\nPlease let us know if you have any questions or would like to proceed.\n\nBest regards,\nThe Craft Pro Team`; // Adjust sender name

      try {
        // Send the email using the utility function
        await sendEmail(data.clientEmail, { subject, body });
        console.log(`[Job: SendReminders] Reminder email sent successfully to ${data.clientEmail} for estimate ${estimateId} (User: ${userId}).`);
        successCount++;

        // Optional: Update the estimate status or add a 'reminderSent' flag in Firestore
        // await doc.ref.update({ reminderSentAt: new Date() });

      } catch (emailError) {
        console.error(`[Job: SendReminders] Failed to send reminder email for estimate ${estimateId} (User: ${userId}) to ${data.clientEmail}:`, emailError);
        failureCount++;
        // Consider logging this failure more formally
      }
    }

    console.log(`[Job: SendReminders] Job finished. Success: ${successCount}, Failures: ${failureCount}.`);

  } catch (error) {
    console.error('[Job: SendReminders] An unexpected error occurred during the job:', error);
    // Log this error for monitoring
  }
}

// --- How to Schedule This Job ---
// 1. Cloud Scheduler (GCP):
//    - Create an HTTP Cloud Scheduler job.
//    - Target URL: An HTTP-triggered Cloud Function or a secured API endpoint in your Next.js app.
//    - Frequency: e.g., '0 9 * * *' (daily at 9 AM).
//    - The target function/endpoint needs to call `sendFollowUpReminders()`.
//    - Ensure proper authentication for the target endpoint (e.g., using service account tokens).
// 2. Cron Job (Self-hosted/Other Platforms):
//    - Set up a cron job on a server.
//    - The job executes a script that calls an API endpoint triggering `sendFollowUpReminders()`.
// 3. Third-Party Schedulers: Services like EasyCron, Cron-job.org.

