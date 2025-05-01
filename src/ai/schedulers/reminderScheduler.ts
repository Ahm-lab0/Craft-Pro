
'use server';
/**
 * @fileOverview Defines a Genkit scheduler to run the auto follow-up reminder flow daily.
 */

import { defineSchedule } from '@genkit-ai/scheduler'; // Import scheduler definition
// Assuming the flow is correctly exported from its file
import { runAutoFollowUpReminder } from '@/ai/flows/autoFollowUpReminderFlow'; // Use the wrapper function

export const reminderScheduler = defineSchedule({
  name: 'reminderScheduler',
  schedule: 'every day 08:00', // runs daily at 8AM (adjust time zone in deployment)
  handler: async () => {
    console.log('[Scheduler: Reminder] Triggering auto follow-up reminder flow...');
    // Invoke the flow using the wrapper function, passing necessary input if required
    // The current flow definition takes an empty object.
    const result = await runAutoFollowUpReminder({});
    console.log('[Scheduler: Reminder] Reminder flow finished.', result);
    // Note: Genkit flow invocation syntax might vary based on version.
    // The snippet uses `.invoke()`, but the project setup uses `runFlow` or direct function calls.
    // Sticking with the existing pattern of calling the exported wrapper function.
  },
});

console.log("Scheduler defined: reminderScheduler");
