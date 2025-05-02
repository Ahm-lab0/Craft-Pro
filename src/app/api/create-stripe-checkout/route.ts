import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use the admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import Firebase Admin Auth
import { getFirestore } from 'firebase-admin/firestore'; // Import admin Firestore
import { logError } from "@/lib/error-logging"; // Import the error logging utility

// Ensure Stripe secret key is loaded correctly from environment variables
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error("CRITICAL: STRIPE_SECRET_KEY environment variable is not set.");
  // Avoid throwing here during module load, handle in POST
}

// Initialize Stripe only if the key exists
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, {
  apiVersion: '2023-08-16', // Use a specific API version
  typescript: true, // Enable TypeScript support
}) : null;

const stripePriceId = process.env.STRIPE_PRICE_ID;
const appUrl = process.env.NEXT_PUBLIC_APP_URL;

// Function to log Stripe errors to Firestore (Using the new utility)
async function logStripeError(error: any, context: string, userId?: string | null, details?: Record<string, any>) {
    await logError(`stripe_${context}`, error, userId, details);
}

// Function to log Stripe activity
async function logStripeActivity(userId: string | null, action: string, details: Record<string, any> = {}) {
    if (!userId) return; // Don't log if user ID is unknown
    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);
        await db.collection('activityLogs').add({ // Use a dedicated collection for activity
            userId: userId,
            service: 'stripe',
            action: action,
            timestamp: new Date(),
            details: details,
        });
        console.log(`Stripe activity logged: ${action} for user ${userId}`);
    } catch (logError: any) {
        console.error(`Failed to log Stripe activity (${action}) for user ${userId}:`, logError);
        // Log this secondary logging error
        await logError('activity_logging_failure', logError, userId, { failedAction: action });
    }
}


export async function POST(req: NextRequest) {
  const contextInfo = { apiRoute: '/api/create-stripe-checkout' };
  // --- Pre-checks ---
  if (!stripe) {
    console.error("Stripe is not initialized. Missing STRIPE_SECRET_KEY.");
    await logError('stripe_config_error', new Error("STRIPE_SECRET_KEY is missing."), null, contextInfo);
    return new NextResponse(
      JSON.stringify({ error: { statusCode: 500, message: "Stripe configuration error." } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
  if (!stripePriceId) {
    console.error("Stripe Price ID (STRIPE_PRICE_ID) is not configured.");
    await logError('stripe_config_error', new Error("STRIPE_PRICE_ID is missing."), null, contextInfo);
    return new NextResponse(
      JSON.stringify({ error: { statusCode: 500, message: "Stripe price configuration error." } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
  if (!appUrl) {
     console.error("Application URL (NEXT_PUBLIC_APP_URL) is not configured.");
      await logError('config_missing_app_url', new Error("NEXT_PUBLIC_APP_URL is missing."), null, contextInfo);
     return new NextResponse(
       JSON.stringify({ error: { statusCode: 500, message: "Application URL configuration error." } }),
       { status: 500, headers: { 'Content-Type': 'application/json' } }
     );
  }

  let userUid: string | null = null; // Initialize userId to null
  let userEmail: string | null | undefined = null;

  try {
    // --- Get Data and Verify Token ---
    let token: string | undefined;
    try {
        const { token: reqToken } = await req.json();
        if (!reqToken || typeof reqToken !== 'string') {
            throw new Error("Authentication token is missing or invalid.");
        }
        token = reqToken;
    } catch (jsonError: any) {
         const reqError = new Error(`Invalid request body: ${jsonError.message}`);
         await logError('request_body_parse_error', reqError, null, contextInfo);
         return new NextResponse(
            JSON.stringify({ error: { statusCode: 400, message: reqError.message } }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    try {
        const adminApp = getFirebaseAdminApp(); // Get initialized Firebase Admin app
        const decodedToken = await getAdminAuth(adminApp).verifyIdToken(token);
        userUid = decodedToken.uid; // Assign userId after successful verification
        userEmail = decodedToken.email;

        if (!userUid || !userEmail) {
          throw new Error("Failed to extract user details from token.");
        }
        console.log(`Verified user ${userEmail} (${userUid}) for Stripe checkout.`);
     } catch (authError: any) {
         console.error("Stripe Checkout: Firebase token verification failed:", authError);
         await logError('auth_token_verification_failed', authError, null, contextInfo);
         throw new Error(`Authentication failed: ${authError.message}`); // Re-throw for outer catch
     }


    // --- Create Stripe Checkout Session ---
    let session: Stripe.Checkout.Session;
    try {
        session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          line_items: [{
            price: stripePriceId,
            quantity: 1,
          }],
          mode: 'subscription',
          success_url: `${appUrl}/dashboard?stripe_session_id={CHECKOUT_SESSION_ID}&status=success`, // Pass session ID for potential fulfillment
          cancel_url: `${appUrl}/dashboard?status=canceled`,
          customer_email: userEmail, // Pre-fill email
          // Optionally link to an existing Stripe Customer ID if you store it
          // customer: existingStripeCustomerId,
          metadata: {
            firebaseUID: userUid, // Store Firebase UID for webhook mapping
          },
          // Add subscription data if needed (e.g., trial period)
          // subscription_data: {
          //   trial_period_days: 7,
          // },
        });
        // Log activity
        await logStripeActivity(userUid, 'create_stripe_checkout_session', { sessionId: session.id, priceId: stripePriceId, email: userEmail });
    } catch (stripeError: any) {
        console.error("Stripe API Error (Checkout Session Creation):", stripeError);
        await logStripeError(stripeError, 'checkout-session-creation', userUid); // Log the error to Firestore
        throw new Error(`Stripe session creation failed: ${stripeError.message}`); // Re-throw to be caught by outer catch
    }


    if (!session.url) {
      const noUrlError = new Error("Stripe session URL was not generated.");
      await logError('stripe_no_checkout_url', noUrlError, userUid, { ...contextInfo, sessionId: session.id });
      throw noUrlError;
    }

    // --- Return Session URL ---
    return NextResponse.json({ url: session.url });

  } catch (error: any) {
    console.error("Stripe Checkout API Error (Outer Catch):", error);
    // Log if not already logged in specific blocks
    if (!error.message?.includes('Stripe') && !error.message?.includes('Authentication failed') && !error.message?.includes('Invalid request body') && !error.message?.includes('configuration error')) {
       await logError('stripe_checkout_api_general', error, userUid, contextInfo);
    }
    // Provide a more generic error message to the client
    let clientMessage = "An error occurred during the checkout process.";
    if (error.type === 'StripeCardError') {
        clientMessage = error.message; // Show Stripe's card error message directly
    } else if (error.message?.includes('Authentication failed')) {
        clientMessage = "Authentication error. Please log in again.";
    }

    return new NextResponse(
      JSON.stringify({ error: { statusCode: 500, message: clientMessage } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
