
'use server';
/**
 * @fileOverview Defines the logic to run the monthly report generation flow for all users, respecting opt-out settings.
 * NOTE: This file NO LONGER defines a Genkit scheduler. Scheduling must be handled externally (e.g., Cloud Scheduler).
 */

// import { defineSchedule } from '@genkit-ai/scheduler'; // Removed scheduler import
import { runGenerateMonthlyReport } from '@/ai/flows/generateMonthlyReportFlow'; // Import the exported wrapper function
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Import admin app initializer
import { getFirestore } from 'firebase-admin/firestore'; // Import Firestore admin

/**
 * Function to be triggered by an external scheduler (e.g., Cloud Scheduler HTTP trigger).
 * Fetches all users and runs the monthly report generation flow for each, respecting opt-out settings.
 */
async function triggerMonthlyReportGeneration() {
    console.log('[Scheduler Task: Monthly Report] Triggering monthly report generation...');
    let usersProcessed = 0;
    let usersSkipped = 0;
    let usersFailed = 0;

    try {
      const adminApp = getFirebaseAdminApp();
      const db = getFirestore(adminApp);
      const usersSnap = await db.collection('users').get(); // Fetch all user documents

      if (usersSnap.empty) {
        console.log('[Scheduler Task: Monthly Report] No users found to generate reports for.');
        return;
      }

      console.log(`[Scheduler Task: Monthly Report] Found ${usersSnap.size} users.`);

      // Iterate through each user and trigger the report generation flow
      for (const userDoc of usersSnap.docs) {
        const userId = userDoc.id;

        try {
            // Fetch user settings to check for opt-out
            const settingsRef = doc(db, `users/${userId}/settings`);
            // const settingsRef = db.collection('users').doc(userId).collection('settings').doc('preferences'); // Example path, adjust if needed

            const settingsSnap = await settingsRef.get();
            const settingsData = settingsSnap.exists ? settingsSnap.data() : {};

             // Check for opt-out flag (adjust field name if different)
            if (settingsData?.monthlyReportsOptOut === true) {
                console.log(`[Scheduler Task: Monthly Report] Skipping report for user ${userId} due to opt-out setting.`);
                usersSkipped++;
                continue; // Skip this user
            }

            console.log(`[Scheduler Task: Monthly Report] Generating report for user ${userId}...`);
            // Call the exported async function for the flow
            const reportResult = await runGenerateMonthlyReport({ userId });
            console.log(`[Scheduler Task: Monthly Report] Report generation result for user ${userId}:`, reportResult.status);
            if (reportResult.status === 'failed') {
                usersFailed++;
            } else {
                usersProcessed++;
            }
        } catch (flowError: any) {
            console.error(`[Scheduler Task: Monthly Report] Error during report generation or settings check for user ${userId}:`, flowError);
            usersFailed++;
        }
      }

      console.log(`[Scheduler Task: Monthly Report] Finished processing users. Generated: ${usersProcessed}, Skipped (Opt-out): ${usersSkipped}, Failed: ${usersFailed}.`);

    } catch (error: any) {
      console.error('[Scheduler Task: Monthly Report] Critical error fetching users:', error);
    }
}

// Remove the defineSchedule block as the package doesn't exist.
// The triggerMonthlyReportGeneration function should be called by an external scheduler (e.g., Cloud Function triggered by Cloud Scheduler).

// Example: If using Cloud Functions with HTTP trigger:
// export const runMonthlyReportJob = functions.https.onRequest(async (req, res) => {
//   try {
//     await triggerMonthlyReportGeneration();
//     res.status(200).send('Monthly report generation triggered successfully.');
//   } catch (error) {
//     console.error('Error in runMonthlyReportJob:', error);
//     res.status(500).send('Monthly report generation failed.');
//   }
// });

console.log("Monthly report generation logic defined. Scheduling needs to be handled externally.");

// Export the trigger function if it needs to be called from elsewhere (e.g., an API route)
export { triggerMonthlyReportGeneration };
