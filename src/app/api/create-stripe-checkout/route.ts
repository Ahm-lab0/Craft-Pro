import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use the admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import Firebase Admin Auth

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

export async function POST(req: NextRequest) {
  // --- Pre-checks ---
  if (!stripe) {
    console.error("Stripe is not initialized. Missing STRIPE_SECRET_KEY.");
    return new NextResponse(
      JSON.stringify({ error: { statusCode: 500, message: "Stripe configuration error." } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
  if (!stripePriceId) {
    console.error("Stripe Price ID (STRIPE_PRICE_ID) is not configured.");
    return new NextResponse(
      JSON.stringify({ error: { statusCode: 500, message: "Stripe price configuration error." } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
  if (!appUrl) {
     console.error("Application URL (NEXT_PUBLIC_APP_URL) is not configured.");
     return new NextResponse(
       JSON.stringify({ error: { statusCode: 500, message: "Application URL configuration error." } }),
       { status: 500, headers: { 'Content-Type': 'application/json' } }
     );
  }

  try {
    // --- Get Data and Verify Token ---
    const { token } = await req.json();
    if (!token) {
        return new NextResponse(
            JSON.stringify({ error: { statusCode: 400, message: "Authentication token is missing." } }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    const adminApp = getFirebaseAdminApp(); // Get initialized Firebase Admin app
    const decodedToken = await getAdminAuth(adminApp).verifyIdToken(token);
    const userUid = decodedToken.uid;
    const userEmail = decodedToken.email;

    if (!userUid || !userEmail) {
      throw new Error("Failed to verify token or extract user details.");
    }

    console.log(`Verified user ${userEmail} (${userUid}) for Stripe checkout.`);

    // --- Create Stripe Checkout Session ---
    const session = await stripe.checkout.sessions.create({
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

    if (!session.url) {
      throw new Error("Stripe session URL was not generated.");
    }

    // --- Return Session URL ---
    return NextResponse.json({ url: session.url });

  } catch (error: any) {
    console.error("Stripe Checkout API Error:", error);
    // Provide a more generic error message to the client
    let clientMessage = "An error occurred during the checkout process.";
    if (error.type === 'StripeCardError') {
        clientMessage = error.message; // Show Stripe's card error message directly
    } else if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
        clientMessage = "Authentication error. Please log in again.";
    }

    return new NextResponse(
      JSON.stringify({ error: { statusCode: 500, message: clientMessage } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
