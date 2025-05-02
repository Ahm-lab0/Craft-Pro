// pages/api/stripe/webhook.ts
import Stripe from "stripe";
import { buffer } from "micro";
import { NextApiRequest, NextApiResponse } from "next"; // Add types for req, res
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Import admin app initializer
import { getFirestore } from 'firebase-admin/firestore'; // Import admin Firestore
import { logError } from "@/lib/error-logging"; // Import the error logging utility

// Initialize Stripe with secret key from environment variables
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error("CRITICAL: STRIPE_SECRET_KEY environment variable is not set.");
  // Handle error appropriately, maybe return 500 immediately in POST?
}
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, {
    apiVersion: '2023-08-16', // Use a specific API version
}) : null;

// Get Stripe webhook secret from environment variables
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
if (!webhookSecret) {
    console.error("CRITICAL: STRIPE_WEBHOOK_SECRET environment variable is not set.");
    // Handle error appropriately
}

// Function to log Stripe errors to Firestore (Using the new utility)
async function logStripeWebhookError(error: any, context: string, eventId?: string, userId?: string | null, accountId?: string | null) {
    await logError(`stripe_webhook_${context}`, error, userId, { stripeEventId: eventId, stripeAccountId: accountId });
}

// Function to log Stripe webhook activity (example, keep existing if preferred)
async function logStripeWebhookActivity(eventId: string, eventType: string, userId: string | null, details: Record<string, any> = {}) {
    if (!userId && !details.accountId && !details.customerId) return; // Avoid logging if no identifier
    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);
        await db.collection('activityLogs').add({ // Use a dedicated collection for activity
            userId: userId || null,
            service: 'stripe_webhook',
            action: eventType, // Use event type as action
            timestamp: new Date(),
            details: {
                eventId,
                ...details, // Include specific event details
            },
        });
        console.log(`Stripe webhook activity logged: ${eventType} (Event: ${eventId})`);
    } catch (logError: any) {
        console.error(`Failed to log Stripe webhook activity (${eventType}):`, logError);
        // Log this secondary logging error
         await logError('activity_logging_failure', logError, userId, { failedAction: eventType, failedService: 'stripe_webhook' });
    }
}

// --- Firestore Update Helper ---
async function updateUserStripeStatus(userId: string, updateData: Record<string, any>) {
    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);
        const userRef = db.collection('users').doc(userId);
        await userRef.set(updateData, { merge: true });
        console.log(`Firestore updated successfully for user ${userId}.`, updateData);
    } catch (dbError: any) {
        console.error(`Failed to update Firestore for user ${userId}:`, dbError);
        await logStripeWebhookError(dbError, 'firestore-update-failure', undefined, userId, updateData.stripeAccountId);
         // Optionally re-throw if the caller needs to know about the DB failure
         // throw dbError;
    }
}
// --- End Firestore Update Helper ---

// Helper function to handle account updates
async function handleAccountUpdate(account: Stripe.Account, eventId: string) {
    let userId: string | null = null;
    const accountId = account.id;
    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);

        // Find user based on the Stripe Account ID (assuming you store it like this)
        const userQuery = db.collection("users").where("stripeAccountId", "==", accountId).limit(1);
        const userSnapshot = await userQuery.get();

        if (userSnapshot.empty) {
            console.warn("Webhook Received: No user found for Stripe account:", accountId);
            // Log this warning to Firestore errors collection
            await logStripeWebhookError({ message: `No user found matching Stripe account ID ${accountId}` }, 'account-update-user-not-found', eventId, undefined, accountId);
            return; // Exit if no matching user
        }

        const userRef = userSnapshot.docs[0].ref;
        userId = userRef.id; // Found the user ID

        // Determine verification status based on charges_enabled and payouts_enabled
        // Also consider requirements.currently_due
        const isVerified = account.charges_enabled && account.payouts_enabled;
        const needsAttention = account.requirements?.currently_due && account.requirements.currently_due.length > 0;

        const updates = {
            stripeStatus: needsAttention ? "action_required" : (isVerified ? "verified" : "unverified"), // More nuanced status
            stripeRequirements: account.requirements?.currently_due || [], // Store currently due requirements
            stripeAccountVerified: isVerified, // Store boolean verification status
            stripeChargesEnabled: account.charges_enabled,
            stripePayoutsEnabled: account.payouts_enabled,
        };

        await updateUserStripeStatus(userId, updates); // Use helper to update Firestore
        await logStripeWebhookActivity(eventId, 'account.updated', userId, { accountId: accountId, newStatus: updates.stripeStatus }); // Log activity
        console.log(`Updated Stripe status for user ${userId} based on account ${accountId} status: ${updates.stripeStatus}`);
    } catch (error: any) {
        console.error(`Error handling account.updated for account ${accountId}:`, error);
        await logStripeWebhookError(error, 'account-update-handler', eventId, userId, accountId);
    }
}

// Helper function to handle checkout completion
async function handleCheckoutCompletion(session: Stripe.Checkout.Session, eventId: string) {
    let userId: string | null = null;
    let customerId: string | null = null;
    let subscriptionId: string | null = null;
    try {
        userId = session.metadata?.firebaseUID || null; // Extract Firebase UID from metadata
        customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id || null;
        subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id || null;

        console.log(`Handling checkout completion for session: ${session.id}, UserID: ${userId}, Customer: ${customerId}, Subscription: ${subscriptionId}`);

        if (!userId) {
            const missingUserIdError = new Error(`Missing firebaseUID in metadata for checkout session ${session.id}. Cannot update user.`);
            console.error(`Webhook Error: ${missingUserIdError.message}`);
            await logStripeWebhookError(missingUserIdError, 'checkout-missing-userid', eventId);
            return; // Stop processing if we can't link to a user
        }
        if (!subscriptionId || !customerId) {
            const missingIdsError = new Error(`Missing subscription or customer ID in checkout session ${session.id}. Cannot update user fully.`);
            console.error(`Webhook Error: ${missingIdsError.message}`);
            await logStripeWebhookError(missingIdsError, 'checkout-missing-ids', eventId, userId);
            // Continue to update what we can, but log the error
        }

        // Update the user document in Firestore
        const updateData = {
            stripeSubscriptionId: subscriptionId || null,
            stripeCustomerId: customerId || null,
            subscriptionStatus: 'active', // Assume active on completion
            plan: 'pro', // Assume this checkout session is for the 'pro' plan
            // Add other fields to update based on your application logic
        };
        await updateUserStripeStatus(userId, updateData); // Use helper function
        await logStripeWebhookActivity(eventId, 'checkout.session.completed', userId, { customerId: customerId, subscriptionId: subscriptionId }); // Log activity
    } catch (error: any) {
        console.error(`Error handling checkout.session.completed for session ${session.id}:`, error);
        await logStripeWebhookError(error, 'checkout-completion-handler', eventId, userId);
    }
}

// Export config and main handler
export const config = { api: { bodyParser: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).end('Method Not Allowed');
    }
    if (!stripe || !webhookSecret) {
        console.error("Stripe webhook handler is not configured correctly (missing keys).");
        await logError('stripe_webhook_config', new Error("Stripe keys/secret missing"), null);
        return res.status(500).send('Webhook Error: Configuration error');
    }

    const sig = req.headers["stripe-signature"];
    let event: Stripe.Event | null = null;
    let eventId: string | undefined;

    try {
        const buf = await buffer(req);

        if (!sig) {
             console.error("Webhook error: Missing stripe-signature header");
             await logError('stripe_webhook_missing_signature', new Error("Missing stripe-signature header"), null);
             return res.status(400).send('Webhook Error: Missing signature');
        }

        // Construct the event using the raw body text and signature
        try {
            event = stripe.webhooks.constructEvent(
              buf.toString(),
              sig,
              webhookSecret
            );
             eventId = event.id; // Get event ID for logging context
        } catch (err: any) {
             console.error(`Webhook signature verification failed: ${err.message}`);
             await logStripeWebhookError(err, 'signature-verification');
             return res.status(400).send(`Webhook Error: ${err.message}`);
        }

        console.log(`Webhook received: ${event.type}, ID: ${eventId}`);

        // Handle the event
        switch (event.type) {
            case "account.updated":
                await handleAccountUpdate(event.data.object as Stripe.Account, eventId);
                break;
            case "checkout.session.completed":
                await handleCheckoutCompletion(event.data.object as Stripe.Checkout.Session, eventId);
                break;
            // Add other event types as needed
            // case 'invoice.payment_succeeded':
            //   // ...
            //   break;
            // case 'customer.subscription.deleted':
            //   // ...
            //   break;
            default:
                console.log(`Unhandled webhook event type: ${event.type}`);
                // Optionally log unhandled events for monitoring
                await logStripeWebhookActivity(eventId, `unhandled_${event.type}`, null, { objectType: (event.data.object as any)?.object });
        }

        res.status(200).json({ received: true });

    } catch (err: any) {
        console.error("❌ Webhook processing error:", err);
        // Log the error with event details if available
        await logStripeWebhookError(err, 'general-handler-error', eventId);
        res.status(500).send(`Webhook Error: ${(err as Error).message || 'Unknown error'}`);
    }
}
