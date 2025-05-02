
'use server';
/**
 * @fileOverview Defines the logic to run the auto follow-up reminder flow.
 * NOTE: This file NO LONGER defines a Genkit scheduler. Scheduling must be handled externally (e.g., Cloud Scheduler).
 */

// import { defineSchedule } from '@genkit-ai/scheduler'; // Removed scheduler import
// Assuming the flow is correctly exported from its file
import { runAutoFollowUpReminder } from '@/ai/flows/autoFollowUpReminderFlow'; // Use the wrapper function

/**
 * Function to be triggered by an external scheduler (e.g., Cloud Scheduler HTTP trigger).
 * Runs the auto follow-up reminder flow.
 */
async function triggerReminderFlow() {
    console.log('[Scheduler Task: Reminder] Triggering auto follow-up reminder flow...');
    // Invoke the flow using the wrapper function, passing necessary input if required
    // The current flow definition takes an empty object.
    const result = await runAutoFollowUpReminder({});
    console.log('[Scheduler Task: Reminder] Reminder flow finished.', result);
}


// Remove the defineSchedule block as the package doesn't exist.
// The triggerReminderFlow function should be called by an external scheduler (e.g., Cloud Function triggered by Cloud Scheduler).

// Example: If using Cloud Functions with HTTP trigger:
// export const runReminderJob = functions.https.onRequest(async (req, res) => {
//   try {
//     await triggerReminderFlow();
//     res.status(200).send('Reminder flow triggered successfully.');
//   } catch (error) {
//     console.error('Error in runReminderJob:', error);
//     res.status(500).send('Reminder flow failed.');
//   }
// });

console.log("Reminder flow logic defined. Scheduling needs to be handled externally.");

// Export the trigger function if it needs to be called from elsewhere (e.g., an API route)
export { triggerReminderFlow };
