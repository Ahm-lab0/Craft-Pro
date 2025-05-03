
// src/app/api/stripe/webhook/route.ts
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { buffer } from 'micro';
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

// Get Firestore instance
let db: ReturnType<typeof getFirestore>;
try {
    const adminApp = getFirebaseAdminApp();
    db = getFirestore(adminApp);
} catch (e) {
    console.error("Failed to initialize Firestore Admin SDK in webhook:", e);
    // Handle error: db won't be available
}


export async function POST(req: NextRequest) {
    if (!stripe || !webhookSecret || !db) {
        console.error("Stripe webhook handler is not configured correctly (missing keys or DB).");
        return new NextResponse('Webhook Error: Configuration error', { status: 500 });
    }


    const buf = await buffer(req);
    const sig = req.headers.get('stripe-signature') as string;
    let event: Stripe.Event;

    try {

        event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
        console.log(`Webhook received: ${event.type}`);

    } catch (err: any) {
      if (err.code === 'ERR_BUFFER_TOO_LARGE') {
        console.error('Webhook error: Request body too large');
        return new NextResponse('Webhook Error: Request body too large', { status: 413 });
      }
      if (!sig) {
        console.error("Webhook error: Missing stripe-signature header");
        return new NextResponse('Webhook Error: Missing signature', { status: 400 });
      }
        console.error(`Webhook signature verification failed: ${err.message}`);
        return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
    }

    // Handle the event
    try {
        switch (event.type) {
            case 'account.updated':
                const account = event.data.object as Stripe.Account; // Cast to Stripe.Account
                console.log("Handling account.updated webhook for account:", account.id);

                // --- Get userId from metadata (SAFER) ---
                const userId = account.metadata?.userId;
                if (!userId) {
                    console.warn(`Webhook Warning: Missing userId in metadata for account ${account.id}. Cannot update Firestore.`);
                    break; // Skip processing if we can't link to a user
                }

                const accountVerified = account.charges_enabled && account.payouts_enabled && account.details_submitted;
                 // More specific check based on requirements:
                const requiresAttention = account.requirements?.currently_due && account.requirements.currently_due.length > 0;
                const stripeStatus = accountVerified ? 'verified' : (requiresAttention ? 'action_required' : 'pending');

                // Update the user document in Firestore
                const userRef = db.collection('users').doc(userId);
                await userRef.set({
                    stripeAccountId: account.id, // Store/update the Stripe Account ID
                    stripeStatus: stripeStatus, // Update derived status
                    stripeAccountVerified: accountVerified, // Store raw verification status
                    stripeRequirements: account.requirements, // Store requirements for potential UI display
                    stripeChargesEnabled: account.charges_enabled,
                    stripePayoutsEnabled: account.payouts_enabled,
                }, { merge: true });

                console.log(`Firestore updated for user ${userId} based on account ${account.id} status: ${stripeStatus}`);
                break;

            case 'checkout.session.completed':
                const session = event.data.object as Stripe.Checkout.Session; // Cast session object
                console.log("Handling checkout.session.completed webhook for session:", session.id);
                // Retrieve the subscription details if needed
                 if (session.subscription) {
                    // Retrieve the subscription ID
                    const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription.id;
                    console.log("Subscription ID:", subscriptionId);

                    // Fetch subscription details to get customer ID, plan, etc.
                    // const subscription = await stripe.subscriptions.retrieve(subscriptionId);

                    // Find the user based on metadata stored during checkout creation
                    const customerFirebaseUID = session.metadata?.firebaseUID;
                    if (customerFirebaseUID) {
                        console.log(`Checkout completed for Firebase UID: ${customerFirebaseUID}`);
                        // Update user's role or subscription status in Firestore
                        const userSubRef = db.collection('users').doc(customerFirebaseUID);
                         await userSubRef.set({
                            stripeSubscriptionId: subscriptionId,
                            stripeCustomerId: session.customer, // Store Stripe Customer ID
                            subscriptionStatus: 'active', // Or fetch from subscription object
                            plan: 'pro', // Set user role/plan based on the checkout
                            // Optionally update custom claims for role-based access control
                        }, { merge: true });
                         console.log(`Subscription status updated for user ${customerFirebaseUID}`);
                    } else {
                        console.warn("Webhook Warning: Missing firebaseUID in checkout session metadata. Cannot link subscription to user.");
                    }
                 } else {
                     console.warn("Webhook Warning: Checkout session completed but no subscription ID found.");
                 }
                break;

             case 'invoice.payment_succeeded':
                const invoice = event.data.object as Stripe.Invoice;
                console.log(`Handling invoice.payment_succeeded for invoice: ${invoice.id}, Customer: ${invoice.customer}`);
                // Update user subscription status or record payment
                // Find user based on invoice.customer (Stripe Customer ID)
                break;

             case 'customer.subscription.deleted':
             case 'customer.subscription.updated':
                const subscription = event.data.object as Stripe.Subscription;
                console.log(`Handling subscription update/delete: ${subscription.id}, Status: ${subscription.status}, Customer: ${subscription.customer}`);
                // Update user role/status in Firestore based on subscription.status (e.g., 'canceled', 'active', 'past_due')
                // Find user based on subscription.customer (Stripe Customer ID)
                break;

            // ... handle other event types as needed

            default:
                console.log(`Unhandled event type ${event.type}`);
        }

        // Return a 200 response to acknowledge receipt of the event
        return NextResponse.json({ received: true });

    } catch (error: any) {
         console.error("Error handling webhook event:", error);
         return new NextResponse('Webhook handler failed', { status: 500 });
    }
}
