
import * as functions from 'firebase-functions/v2';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import * as logger from 'firebase-functions/logger';

// Initialize Firebase Admin SDK only once
if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();

// Schedule set to run approximately every 24 hours.
// For precise timing (e.g., 9 AM daily), use 'every day 09:00'.
export const autoFollowup = functions.pubsub.schedule('every 24 hours')
  .timeZone('America/Chicago') // Set to your desired timezone
  .onRun(async (context) => {
    logger.info(`Starting autoFollowup function execution at ${context.timestamp}`);

    const now = Timestamp.now();
    // Default threshold: 2 days (48 hours)
    let defaultThresholdDays = 2;
    // Calculate threshold date based on default
    const thresholdDate = Timestamp.fromMillis(now.toMillis() - defaultThresholdDays * 24 * 60 * 60 * 1000);

    logger.info(`Threshold date set to: ${thresholdDate.toDate().toISOString()}`);

    try {
      // --- TEMPORARY TEST QUERY ---
      try {
          logger.info("Running temporary test query...");
          const testQuery = await db.collectionGroup('estimates')
              .where('clientApproval.status', '==', 'pending')
              .where('createdAt', '<=', new Date()) // Using Date directly for simplicity in test
              .limit(1)
              .get();
          logger.info(`Test query found ${testQuery.docs.length} matching documents.`);
          if (testQuery.empty) {
             logger.info("Test query successful (returned 0 documents - check if data exists).");
          } else {
               logger.info("Test query successful (returned 1+ documents).");
          }
      } catch (testError: any) {
          logger.error("TEMPORARY TEST QUERY FAILED:", testError.message, testError);
          // Log the error but continue with the main logic to see if that works
      }
      // --- END TEMPORARY TEST QUERY ---


      // Query estimates pending approval and older than the threshold
      const estimatesSnap = await db.collectionGroup('estimates')
        .where('clientApproval.status', '==', 'pending') // Check the approval status field
        .where('createdAt', '<=', thresholdDate) // Check creation date against threshold
        .get();

      if (estimatesSnap.empty) {
        logger.info("No estimates found requiring follow-up.");
        return null; // Exit gracefully if no estimates match
      }

      logger.info(`Found ${estimatesSnap.size} estimates potentially needing follow-up.`);

      const batch = db.batch();
      let remindersToSendCount = 0;

      for (const doc of estimatesSnap.docs) {
        const estimate = doc.data();
        const estimateId = doc.id;
        const userId = doc.ref.parent.parent?.id; // Extract userId from path

        if (!userId) {
          logger.warn(`Could not determine userId for estimate ${estimateId}, skipping.`);
          continue;
        }

        // Basic validation of required estimate fields
        if (!estimate.clientEmail || !estimate.clientName) {
            logger.warn(`Estimate ${estimateId} (User: ${userId}) is missing clientEmail or clientName, skipping.`);
            continue;
        }

        // Fetch user notification preferences from their settings document
        // Adjust path if settings are stored differently, e.g., directly on user doc
        const settingsRef = db.doc(`users/${userId}/settings`); // Path assumes settings subcollection
        const settingsSnap = await settingsRef.get();
        const settingsData = settingsSnap.exists ? settingsSnap.data() : {};

        // Use the specific follow-up interval from the estimate data, fallback to default
        const intervalDays = estimate.followUps?.intervalDays ?? defaultThresholdDays;
        const customThresholdDate = Timestamp.fromMillis(now.toMillis() - intervalDays * 24 * 60 * 60 * 1000);

        // Check if follow-ups are enabled for this specific estimate
        const followUpsEnabled = estimate.followUps?.enabled !== false; // Default to true if undefined

        // Check user-level opt-out from settings
        const userOptedOut = settingsData?.autoRemindersOptOut === true;

        // Check if a reminder was sent recently (within the custom interval)
        const reminderRecentlySent = estimate.lastRemindedAt && estimate.lastRemindedAt instanceof Timestamp && estimate.lastRemindedAt.toMillis() >= customThresholdDate.toMillis();


        if (userOptedOut) {
          logger.info(`User ${userId} opted out of reminders, skipping estimate ${estimateId}.`);
          continue;
        }
        if (!followUpsEnabled) {
            logger.info(`Follow-ups disabled for estimate ${estimateId}, skipping.`);
            continue;
        }
        if (reminderRecentlySent) {
          logger.info(`Reminder recently sent for estimate ${estimateId} (within ${intervalDays} days), skipping.`);
          continue;
        }
        // Check if the estimate creation date is older than the *calculated* threshold for *this specific* estimate
        if (estimate.createdAt && estimate.createdAt instanceof Timestamp && estimate.createdAt.toMillis() > customThresholdDate.toMillis()) {
             logger.info(`Estimate ${estimateId} is not yet older than its custom interval (${intervalDays} days), skipping.`);
             continue; // Skip if not old enough based on its own interval
        }


        logger.info(`Preparing reminder for estimate ${estimateId} (User: ${userId}) to ${estimate.clientEmail}.`);

        // Add email document to the 'mail' collection for Trigger Email extension
        const mailRef = db.collection('mail').doc(); // Auto-generate ID
        batch.set(mailRef, {
          to: [estimate.clientEmail], // Ensure 'to' is an array for Trigger Email
          message: {
            subject: `Reminder: Your Estimate Awaits Approval (ID: ${estimateId})`,
            // Customize the email body as needed
            html: `
              <p>Hi ${estimate.clientName || 'there'},</p>
              <p>This is a friendly reminder regarding the estimate (ID: ${estimateId}) we sent for "${estimate.description || 'Your Project'}".</p>
              <p>Please let us know if you have any questions or would like to proceed.</p>
              <p>Best regards,<br/>Craft Pro</p> {/* Updated App Name */}
            ` // Basic HTML example
          }
        });

        // Update last reminded timestamp on the estimate document
        batch.update(doc.ref, { lastRemindedAt: now });
        remindersToSendCount++;
      }

      if (remindersToSendCount > 0) {
        await batch.commit();
        logger.info(`Successfully committed batch: Sent ${remindersToSendCount} reminders.`);
      } else {
         logger.info("No reminders needed to be sent in this run after checking preferences and timestamps.");
      }

      return { successCount: remindersToSendCount };

    } catch (error) {
      logger.error("Error executing autoFollowup function:", error);
      // Optional: Rethrow or handle error appropriately
      // throw new functions.https.HttpsError('internal', 'Failed to process estimate follow-ups.');
      return null; // Indicate failure or incomplete run
    }
  });

