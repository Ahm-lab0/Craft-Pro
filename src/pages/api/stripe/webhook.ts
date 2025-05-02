// pages/api/stripe/webhook.ts
import Stripe from "stripe";
import { buffer } from "micro";
import { NextApiRequest, NextApiResponse } from "next"; // Add types for req, res
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Import admin app initializer
import { getFirestore } from 'firebase-admin/firestore'; // Import admin Firestore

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

// Function to log Stripe errors to Firestore
async function logStripeError(error: any, context: string, eventId?: string, userId?: string | null, accountId?: string | null) {
    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);
        await db.collection('errors').add({
            type: 'stripe_webhook',
            message: error.message || 'Unknown Stripe webhook error',
            code: error.code,
            statusCode: error.statusCode,
            userId: userId || null,
            stripeAccountId: accountId || null,
            stripeEventId: eventId || null,
            timestamp: new Date(),
            context: context,
            rawError: error.toString(),
        });
        console.log('Stripe webhook error logged to Firestore.');
    } catch (logError) {
        console.error('Failed to log Stripe webhook error to Firestore:', logError);
    }
}

// Function to log Stripe webhook activity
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
    } catch (logError) {
        console.error(`Failed to log Stripe webhook activity (${eventType}):`, logError);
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
        // Log this error specifically
        await logStripeError(dbError, 'firestore-update-failure', undefined, userId, updateData.stripeAccountId);
        // Depending on requirements, you might want to retry or alert monitoring
    }
}
// --- End Firestore Update Helper ---


export const config = { api: { bodyParser: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).end('Method Not Allowed');
    }
    if (!stripe || !webhookSecret) {
        console.error("Stripe webhook handler is not configured correctly (missing keys).");
        return res.status(500).send('Webhook Error: Configuration error');
    }

    const sig = req.headers["stripe-signature"];
    let event: Stripe.Event | null = null; // Initialize event as null

    try {
        const buf = await buffer(req);

        if (!sig) {
             console.error("Webhook error: Missing stripe-signature header");
             return res.status(400).send('Webhook Error: Missing signature');
        }

        // Construct the event using the raw body text and signature
        try {
            event = stripe.webhooks.constructEvent(
              buf.toString(), // Pass buffer as string
              sig,
              webhookSecret
            );
        } catch (err: any) {
             console.error(`Webhook signature verification failed: ${err.message}`);
             // Log verification failure specifically
             await logStripeError(err, 'webhook-signature-verification');
             return res.status(400).send(`Webhook Error: ${err.message}`);
        }

        console.log(`Webhook received: ${event.type}, ID: ${event.id}`);

        // Handle the event
        let userId: string | null = null;
        let accountId: string | null = null;
        let customerId: string | Stripe.Customer | Stripe.DeletedCustomer | null = null;
        let eventSpecificDetails: Record<string, any> = {}; // Details for logging

        switch (event.type) {
            case 'account.updated':
                const account = event.data.object as Stripe.Account;
                accountId = account.id;
                userId = account.metadata?.userId || null; // Get userId from metadata
                eventSpecificDetails = { accountId: accountId, requirements: account.requirements, charges_enabled: account.charges_enabled, payouts_enabled: account.payouts_enabled };
                console.log(`Handling account.updated for account: ${accountId}, UserID (metadata): ${userId}`);

                if (!userId) {
                    console.warn(`Webhook Warning: Missing userId in metadata for account ${accountId}. Cannot update Firestore.`);
                    // Log this specifically if needed
                    await logStripeError({ message: "Missing userId in account metadata" }, 'account-updated-missing-userid', event.id, null, accountId);
                    break; // Skip processing if we can't link to a user
                }

                const accountVerified = account.charges_enabled && account.payouts_enabled && account.details_submitted;
                const requiresAttention = account.requirements?.currently_due && account.requirements.currently_due.length > 0;
                const stripeStatus = accountVerified ? 'verified' : (requiresAttention ? 'action_required' : 'pending');

                const updateData = {
                    stripeAccountId: account.id,
                    stripeStatus: stripeStatus,
                    stripeAccountVerified: accountVerified,
                    stripeRequirements: account.requirements,
                    stripeChargesEnabled: account.charges_enabled,
                    stripePayoutsEnabled: account.payouts_enabled,
                };
                await updateUserStripeStatus(userId, updateData); // Use helper function
                await logStripeWebhookActivity(event.id, event.type, userId, eventSpecificDetails); // Log activity
                break;

            case 'checkout.session.completed':
                const session = event.data.object as Stripe.Checkout.Session;
                userId = session.metadata?.firebaseUID || null; // Get Firebase UID from metadata
                customerId = session.customer;
                eventSpecificDetails = { sessionId: session.id, customerId: customerId, subscriptionId: session.subscription };
                console.log(`Handling checkout.session.completed for session: ${session.id}, UserID (metadata): ${userId}`);

                 if (session.subscription) {
                    const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription.id;
                    console.log("Subscription ID:", subscriptionId);

                    if (userId) {
                        const subUpdateData = {
                            stripeSubscriptionId: subscriptionId,
                            stripeCustomerId: typeof customerId === 'string' ? customerId : customerId?.id, // Store Customer ID string
                            subscriptionStatus: 'active', // Assuming immediate activation
                            plan: 'pro', // Assuming this checkout is for the 'pro' plan
                        };
                         await updateUserStripeStatus(userId, subUpdateData); // Use helper function
                         await logStripeWebhookActivity(event.id, event.type, userId, eventSpecificDetails); // Log activity
                    } else {
                        console.warn("Webhook Warning: Missing firebaseUID in checkout session metadata. Cannot link subscription to user.");
                        await logStripeError({ message: "Missing firebaseUID in checkout session metadata" }, 'checkout-session-completed-missing-userid', event.id, null);
                    }
                 } else {
                     console.warn(`Webhook Warning: Checkout session ${session.id} completed but no subscription ID found.`);
                     await logStripeError({ message: "Checkout session completed without subscription ID" }, 'checkout-session-completed-no-subscription', event.id, userId);
                 }
                break;

             case 'invoice.payment_succeeded':
                const invoice = event.data.object as Stripe.Invoice;
                accountId = typeof invoice.account === 'string' ? invoice.account : null; // Get connected account ID if applicable
                customerId = invoice.customer;
                eventSpecificDetails = { invoiceId: invoice.id, customerId: customerId, accountId: accountId, amountPaid: invoice.amount_paid };
                console.log(`Handling invoice.payment_succeeded for invoice: ${invoice.id}, Customer: ${customerId}, Account: ${accountId}`);
                // TODO: Fetch user based on invoice.customer (Stripe Customer ID) and update subscription/payment status
                // Example: const user = await findUserByStripeCustomerId(invoice.customer); if (user) { await updateUserSubscriptionStatus(user.id, 'active'); await logStripeWebhookActivity(event.id, event.type, user.id, eventSpecificDetails); }
                break;

             case 'customer.subscription.deleted':
             case 'customer.subscription.updated':
                const subscription = event.data.object as Stripe.Subscription;
                accountId = typeof subscription.account === 'string' ? subscription.account : null; // Get connected account ID if applicable
                customerId = subscription.customer;
                eventSpecificDetails = { subscriptionId: subscription.id, customerId: customerId, accountId: accountId, status: subscription.status };
                console.log(`Handling subscription update/delete: ${subscription.id}, Status: ${subscription.status}, Customer: ${customerId}, Account: ${accountId}`);
                // TODO: Fetch user based on subscription.customer (Stripe Customer ID) and update role/status in Firestore
                // Example: const user = await findUserByStripeCustomerId(subscription.customer); if (user) { await updateUserSubscriptionStatus(user.id, subscription.status); await logStripeWebhookActivity(event.id, event.type, user.id, eventSpecificDetails); }
                break;

            // ... handle other event types as needed

            default:
                console.log(`Unhandled event type ${event.type}`);
                // Optionally log unhandled events for monitoring
                await logStripeWebhookActivity(event.id, `unhandled_${event.type}`, null, { objectType: (event.data.object as any)?.object });
        }

        // Return a 200 response to acknowledge receipt of the event
        res.status(200).send(`Received event: ${event.id}`);

    } catch (error: any) {
         console.error("Error handling webhook event:", error);
         // Log the error with event details if available
         await logStripeError(error, 'webhook-general-handler-error', event?.id);
         res.status(500).send('Webhook handler failed');
    }
}

// Placeholder function - replace with your actual logic to find user by Stripe ID
// async function findUserByStripeCustomerId(customerId: string | Stripe.Customer | Stripe.DeletedCustomer | null): Promise<{ id: string } | null> {
//     if (!customerId || typeof customerId !== 'string') return null;
//     // Query your Firestore 'users' collection where stripeCustomerId === customerId
//     return null;
// }

// Placeholder function - replace with your actual logic to update user subscription
// async function updateUserSubscriptionStatus(userId: string, status: Stripe.Subscription.Status) {
//     // Update the user document in Firestore based on the Stripe subscription status
// }
