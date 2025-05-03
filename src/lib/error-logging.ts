// lib/error-logging.ts
'use server'; // Indicate server-side usage

import { db } from '@/lib/firebase/server'; // Use server-side Firestore instance (getFirestore from admin)
import { Timestamp } from 'firebase-admin/firestore'; // Use admin timestamp


/**
 * Logs an error to the console with additional details.
 *
 * @param message A message describing the error.
 * @param error The Error object that was caught.
 */
export function logErrorConsole(message: string, error: Error) {
    console.error(message);
    console.error("Error details:", { message: error.message, stack: error.stack });
}


/**
 * Logs an error to the Firestore 'errorLogs' collection.
 *
 * @param type A category for the error (e.g., 'stripe_payment', 'firestore_read', 'genkit_flow').
 * @param error The Error object that was caught.
 * @param userId The ID of the user experiencing the error, if available.
 * @param context Optional additional context data (e.g., relevant IDs, input parameters).
 */
export async function logError(
  type: string,
  error: Error,
  userId?: string | null, // Allow null for userId
  context?: Record<string, any>
) {
  try {
    const firestore = db(); // Get Firestore instance
    await firestore.collection("errorLogs").add({
      type,
      message: error.message || 'Unknown error message',
      stack: error.stack || null, // Include stack trace if available
      userId: userId || null, // Store null if undefined
      context: context || null, // Store null if undefined
      timestamp: Timestamp.now() // Use Firestore server timestamp
    });
    console.log(`Error logged to Firestore - Type: ${type}, User: ${userId || 'N/A'}`);
  } catch (loggingError: any) {
    // Log the logging error itself to the console to avoid infinite loops
    console.error("FATAL: Failed to log error to Firestore:", loggingError);
    console.error("Original error details:", { type, message: error?.message, userId, context });
  }
}

// --- Example Usage (inside a catch block in an API route or server action) ---
/*
import { logError } from '@/lib/error-logging';

// ... inside an async function, e.g., an API route handler ...

let userId: string | null = null; // Get user ID from auth context if possible

try {
  // ... perform some operation, e.g., Stripe API call ...
  const result = await someRiskyOperation();

} catch (err: any) { // Catch any error
  console.error("Operation failed:", err); // Log to console as well

  // Log detailed error to Firestore
  await logError(
    'stripe_payment', // Error category
    err,              // The caught Error object
    userId,           // User ID if available
    { invoiceId: "INV123", amount: 5000 } // Example context
  );

  // Re-throw the error or return an appropriate error response to the client
  // For API routes: return new Response(JSON.stringify({ error: 'Payment processing failed' }), { status: 500 });
  // For Server Actions: throw new Error('Payment processing failed');
}
*/

