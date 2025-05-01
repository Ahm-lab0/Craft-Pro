'use server';
/**
 * @fileOverview Defines a Genkit scheduler to run the monthly report generation flow for all users.
 */

import { defineSchedule } from '@genkit-ai/scheduler';
import { runGenerateMonthlyReport } from '@/ai/flows/generateMonthlyReportFlow'; // Import the exported wrapper function
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Import admin app initializer
import { getFirestore } from 'firebase-admin/firestore'; // Import Firestore admin

// Define the scheduler
export const monthlyReportScheduler = defineSchedule({
  name: 'monthlyReportScheduler',
  schedule: 'every month on the 1st at 07:00', // Runs on the 1st of each month at 7 AM (adjust time zone)
  handler: async () => {
    console.log('[Scheduler: Monthly Report] Triggering monthly report generation for all users...');
    let usersProcessed = 0;
    let usersFailed = 0;

    try {
      const adminApp = getFirebaseAdminApp();
      const db = getFirestore(adminApp);
      const usersSnap = await db.collection('users').get(); // Fetch all user documents

      if (usersSnap.empty) {
        console.log('[Scheduler: Monthly Report] No users found to generate reports for.');
        return;
      }

      console.log(`[Scheduler: Monthly Report] Found ${usersSnap.size} users.`);

      // Iterate through each user and trigger the report generation flow
      for (const userDoc of usersSnap.docs) {
        const userId = userDoc.id;
        console.log(`[Scheduler: Monthly Report] Generating report for user ${userId}...`);
        try {
           // Call the exported async function for the flow
          const reportResult = await runGenerateMonthlyReport({ userId });
          console.log(`[Scheduler: Monthly Report] Report generation result for user ${userId}:`, reportResult.status);
          if (reportResult.status === 'failed') {
              usersFailed++;
          } else {
              usersProcessed++;
          }
        } catch (flowError: any) {
            console.error(`[Scheduler: Monthly Report] Error generating report for user ${userId}:`, flowError);
            usersFailed++;
        }
      }

      console.log(`[Scheduler: Monthly Report] Finished processing users. Success: ${usersProcessed}, Failed: ${usersFailed}.`);

    } catch (error: any) {
      console.error('[Scheduler: Monthly Report] Critical error fetching users:', error);
    }
  },
});

console.log("Scheduler defined: monthlyReportScheduler");
