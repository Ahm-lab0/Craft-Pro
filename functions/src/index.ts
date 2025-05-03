/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */
import * as functions from 'firebase-functions/v2/scheduler'; // Use scheduler import
import * as logger from 'firebase-functions/logger';
// Import the specific wrapper function from the correct path
import { sendReminders } from '@/ai/flows/sendReminders';

// Export existing functions
export { autoFollowup } from "./auto-followup";
export { scheduledMaterialSync } from "./material-sync"; // Export the material sync function

/**
 * Scheduled function to run the reminders flow daily.
 */
export const scheduledReminders = functions.onSchedule('every 24 hours', async (event) => {
    logger.info("Triggering scheduled reminders flow...", { scheduleTime: event.scheduleTime });
    try {
        // Call the exported wrapper function for the flow
        const result = await sendReminders();
        logger.info("Scheduled reminders flow completed successfully.", result);
        return null; // Indicate successful completion
    } catch (error: any) {
        logger.error("Error running scheduled reminders flow:", error);
        // Optionally rethrow or handle error appropriately
        return null; // Indicate completion even on error
    }
});


// Example HTTP function (remove if not needed)
// import {onRequest} from "firebase-functions/v2/https";
// import * as logger from "firebase-functions/logger";
// export const helloWorld = onRequest((request, response) => {
//   logger.info("Hello logs!", {structuredData: true});
//   response.send("Hello from Firebase!");
// });

// Example Firestore trigger (remove if not needed)
// import {onDocumentCreated} from "firebase-functions/v2/firestore";
// export const makeuppercase = onDocumentCreated("/messages/{documentId}", (event) => {
//    const original = event.data?.data()?.original;
//    logger.log("Uppercasing", event.params.documentId, original);
//    const uppercase = original.toUpperCase();
//    return event.data?.ref.set({uppercase}, {merge: true});
// });
