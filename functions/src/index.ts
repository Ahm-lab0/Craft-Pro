/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

// Export functions from separate files
export { autoFollowup } from "./auto-followup";
export { scheduledMaterialSync } from "./material-sync"; // Export the new function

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
