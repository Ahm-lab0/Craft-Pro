// pages/api/stripe/create-account-link.ts
import Stripe from "stripe";
import { NextApiRequest, NextApiResponse } from "next";
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Import admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import admin auth

// Initialize Stripe with secret key from environment variables
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error("CRITICAL: STRIPE_SECRET_KEY environment variable is not set.");
  // Avoid throwing here during module load, handle in handler
}
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, {
    apiVersion: '2023-08-16', // Use a specific API version
}) : null;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Ensure Stripe is initialized
  if (!stripe) {
    console.error("Stripe is not initialized. Missing STRIPE_SECRET_KEY.");
    return res.status(500).json({ error: "Stripe configuration error." });
  }

  // Ensure it's a POST request
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }

  // Validate user session using Firebase Admin SDK
  const authorizationHeader = req.headers.authorization;
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or invalid Authorization header.' });
  }
  const token = authorizationHeader.split('Bearer ')[1];

  let userIdFromToken: string;
  try {
    const adminApp = getFirebaseAdminApp();
    const decodedToken = await getAdminAuth(adminApp).verifyIdToken(token);
    userIdFromToken = decodedToken.uid;
    console.log(`Stripe Connect: Verified user ${userIdFromToken}`);
  } catch (authError: any) {
    console.error("Stripe Connect: Firebase token verification failed:", authError);
    return res.status(401).json({ error: `Authentication failed: ${authError.message}` });
  }

  // Optional: Verify userId from body matches token userId
  const userIdFromBody = req.body.userId;
  if (userIdFromBody && userIdFromToken !== userIdFromBody) {
     console.warn(`Stripe Connect: User ID mismatch. Token UID: ${userIdFromToken}, Body UID: ${userIdFromBody}`);
     // Decide how to handle mismatch - returning error is safer
     return res.status(400).json({ error: 'User ID mismatch.' });
  }

  // Ensure NEXT_PUBLIC_APP_URL is configured
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) {
      console.error("CRITICAL: NEXT_PUBLIC_APP_URL environment variable is not set.");
      return res.status(500).json({ error: "Application URL configuration error." });
  }


  try {
    // TODO: Check if the user already has a Stripe Account ID stored in your database
    // const existingStripeAccountId = await getUserStripeAccountId(userIdFromToken);
    // if (existingStripeAccountId) { ... handle existing account ... }

    // Create a Stripe Express account
    const account = await stripe.accounts.create({
      type: "express",
      country: 'US', // Specify country or make dynamic
      email: req.body.email || undefined, // Optional: Prefill email if available
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true }
      },
       business_type: 'individual', // Or 'company' - depends on your needs
      // Add business_profile for better onboarding experience
      business_profile: {
          mcc: '5734', // Example MCC for Computer Software Stores, choose appropriate one
          url: appUrl, // Your application's URL
          product_description: 'Estimate and invoicing services for contractors via Craft Pro', // Describe your service
      },
      metadata: { userId: userIdFromToken } // Link Firebase UID in Stripe metadata
    });

    // TODO: Store the account.id securely in your database associated with the Firebase user (userIdFromToken)

    // Create an account link for onboarding
    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: `${appUrl}/dashboard/settings?stripe_refresh=1`, // URL if link expires
      return_url: `${appUrl}/dashboard/settings?stripe_return=1`, // URL after successful onboarding
      type: "account_onboarding"
    });

    res.status(200).json({ url: accountLink.url });

  } catch (err: any) {
    console.error("Stripe Connect API error:", err);
    // Provide a more specific error message if possible
    res.status(500).json({ error: err.message || "Stripe connection failed" });
  }
}
