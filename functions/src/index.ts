/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */
import * as schedulerFunctions from 'firebase-functions/v2/scheduler'; // Use scheduler import
import * as logger from 'firebase-functions/logger';
// Import the specific wrapper function for the DEADLINE reminder flow
import { runDeadlineReminderFlow } from '@/ai/flows/reminder-system.flow'; // Adjust path if necessary
// Import the specific wrapper function for the AUTO-FOLLOWUP reminder flow
import { runAutoFollowUpReminder } from '@/ai/flows/autoFollowUpReminderFlow'; // Adjust path if necessary
// Import the report generation wrapper function
import { runGenerateMonthlyReport } from '@/ai/flows/generateMonthlyReportFlow'; // Adjust path
import { triggerMonthlyReportGeneration } from '@/ai/schedulers/monthlyReportScheduler'; // Import logic from scheduler file


// Export existing functions if they don't conflict
export { autoFollowup } from "./auto-followup"; // Keep this if it's still used for estimate follow-ups
export { scheduledMaterialSync } from "./material-sync";

/**
 * Scheduled function to run the DEADLINE reminders flow daily at 9 AM.
 * This function calls the Genkit flow defined in reminder-system.flow.ts.
 * NOTE: The handling of the streamed output from deadlineReminderFlow needs
 * to be implemented separately (e.g., writing to Pub/Sub, another DB collection).
 * This trigger function just initiates the flow.
 */
export const scheduleDeadlineReminders = schedulerFunctions.onSchedule('every day 09:00', async (event) => {
    logger.info("Triggering scheduled DEADLINE reminders flow...", { scheduleTime: event.scheduleTime });
    try {
        // Call the exported wrapper function for the flow
        await runDeadlineReminderFlow(); // This initiates the flow
        logger.info("Scheduled DEADLINE reminders flow initiation completed.");
        // Handling of the streamed chunks happens based on how the flow/infra is set up.
        return null; // Indicate successful triggering
    } catch (error: any) {
        logger.error("Error running scheduled DEADLINE reminders flow:", error);
        // Optionally rethrow or handle error appropriately
        return null; // Indicate completion even on error
    }
});


/**
 * Scheduled function to run the AUTO-FOLLOWUP reminders flow daily.
 * This calls the flow defined in autoFollowUpReminderFlow.ts
 */
export const scheduledAutoFollowUpReminders = schedulerFunctions.onSchedule('every 24 hours', async (event) => {
    logger.info("Triggering scheduled AUTO-FOLLOWUP reminders flow...", { scheduleTime: event.scheduleTime });
    try {
        // Call the exported wrapper function for the flow
        const result = await runAutoFollowUpReminder({}); // Pass empty input if required by schema
        logger.info("Scheduled AUTO-FOLLOWUP reminders flow completed successfully.", result);
        return null; // Indicate successful completion
    } catch (error: any) {
        logger.error("Error running scheduled AUTO-FOLLOWUP reminders flow:", error);
        // Optionally rethrow or handle error appropriately
        return null; // Indicate completion even on error
    }
});


/**
 * Scheduled function to run the MONTHLY report generation for all users.
 * This calls the logic defined in monthlyReportScheduler.ts
 */
export const scheduleMonthlyReportJob = schedulerFunctions.onSchedule('1 of month 07:00', async (event) => { // Correct cron syntax for 1st day at 7am
    logger.info("Triggering scheduled MONTHLY report generation job...", { scheduleTime: event.scheduleTime });
    try {
        // Call the exported trigger function from the scheduler file
        await triggerMonthlyReportGeneration();
        logger.info("Scheduled MONTHLY report generation job completed successfully.");
        return null; // Indicate successful completion
    } catch (error: any) {
        logger.error("Error running scheduled MONTHLY report generation job:", error);
        // Optionally rethrow or handle error appropriately
        return null; // Indicate completion even on error
    }
});


// --- REMOVE PREVIOUS scheduledReminders export if it's replaced ---
// If the new scheduleDeadlineReminders replaces the old scheduledReminders logic,
// remove the old export:
// export { scheduledReminders } from "./index-old"; // Or wherever it was previously defined


// Example HTTP function (keep or remove as needed)
// import {onRequest} from "firebase-functions/v2/https";
// export const helloWorld = onRequest((request, response) => {
//   logger.info("Hello logs!", {structuredData: true});
//   response.send("Hello from Firebase!");
// });
