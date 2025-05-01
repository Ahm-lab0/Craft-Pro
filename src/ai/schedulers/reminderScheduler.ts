'use server';
/**
 * @fileOverview Defines a Genkit scheduler to run the auto follow-up reminder flow daily.
 */

import { defineSchedule } from '@genkit-ai/scheduler'; // Import scheduler definition
import { runAutoFollowUpReminder } from '@/ai/flows/autoFollowUpReminderFlow'; // Import the *exported wrapper function*

// Define the scheduler
export const reminderScheduler = defineSchedule({
  name: 'reminderScheduler',
  schedule: 'every day 08:00', // Runs daily at 8 AM (adjust time zone as needed in deployment)
  handler: async () => {
    console.log('[Scheduler: Reminder] Triggering auto follow-up reminder flow...');
    // Call the exported async function for the flow
    // Pass an empty object as input since the flow doesn't require specific input currently
    const result = await runAutoFollowUpReminder({});
    console.log('[Scheduler: Reminder] Reminder flow finished.', result);
  },
});

console.log("Scheduler defined: reminderScheduler");
