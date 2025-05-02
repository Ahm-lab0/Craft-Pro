// pages/api/stripe/create-account-link.ts
import Stripe from "stripe";
import { NextApiRequest, NextApiResponse } from "next";
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Import admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import admin auth
import { getFirestore } from 'firebase-admin/firestore'; // Import admin Firestore
import { logError } from "@/lib/error-logging"; // Import the error logging utility

// Initialize Stripe with secret key from environment variables
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error("CRITICAL: STRIPE_SECRET_KEY environment variable is not set.");
  // Avoid throwing here during module load, handle in handler
}
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, {
    apiVersion: '2023-08-16', // Use a specific API version
}) : null;

// Function to log general Stripe errors to Firestore (Using the new utility)
async function logStripeError(error: any, context: string, userId?: string | null, accountId?: string | null) {
    await logError(`stripe_${context}`, error, userId, { stripeAccountId: accountId });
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


export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Ensure Stripe is initialized
  if (!stripe) {
    console.error("Stripe is not initialized. Missing STRIPE_SECRET_KEY.");
    // Log this configuration error
    await logError('stripe_config_error', new Error("STRIPE_SECRET_KEY is missing."), null, { context: 'create-account-link' });
    return res.status(500).json({ error: "Stripe configuration error." });
  }

  // --- START Key Validation (Example for GET request) ---
  if (req.method === 'GET') {
      try {
          const account = await stripe.accounts.retrieve('acct_1KtuPQEmlCVCWHiz');
          console.log('Stripe API Key Validation Success: Retrieved account details.');
          return res.status(200).json({ message: 'Stripe key appears valid.' });
      } catch (error: any) {
          console.error('Stripe API Key Validation Error:', error.message);
          await logStripeError(error, 'key-validation'); // Log validation error
          return res.status(500).json({ error: 'Stripe key is invalid or Stripe API is unavailable.', details: error.message });
      }
  }
  // --- END Key Validation ---


  // Ensure it's a POST request for onboarding link creation
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST', 'GET']); // Allow GET for validation
    return res.status(405).end('Method Not Allowed');
  }

  let userIdFromToken: string | null = null;
  let userEmail: string | undefined;
  let account: Stripe.Account | null = null;
  const contextInfo = { apiRoute: '/api/stripe/create-account-link' };

  try {
      // Validate user session using Firebase Admin SDK
      const authorizationHeader = req.headers.authorization;
      if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
        const authError = new Error('Unauthorized: Missing or invalid Authorization header.');
        await logError('auth_missing_header', authError, null, contextInfo);
        return res.status(401).json({ error: authError.message });
      }
      const token = authorizationHeader.split('Bearer ')[1];

      try {
        const adminApp = getFirebaseAdminApp();
        const decodedToken = await getAdminAuth(adminApp).verifyIdToken(token);
        userIdFromToken = decodedToken.uid;
        userEmail = decodedToken.email; // Get user email
        console.log(`Stripe Connect: Verified user ${userIdFromToken}`);
      } catch (authError: any) {
        console.error("Stripe Connect: Firebase token verification failed:", authError);
        await logError('auth_token_verification_failed', authError, null, contextInfo);
        return res.status(401).json({ error: `Authentication failed: ${authError.message}` });
      }

      // Optional: Verify userId from body matches token userId
      const userIdFromBody = req.body.userId;
      if (userIdFromBody && userIdFromToken !== userIdFromBody) {
         console.warn(`Stripe Connect: User ID mismatch. Token UID: ${userIdFromToken}, Body UID: ${userIdFromBody}`);
         const mismatchError = new Error('User ID mismatch between token and request body.');
         await logError('auth_user_id_mismatch', mismatchError, userIdFromToken, { ...contextInfo, bodyUserId: userIdFromBody });
         return res.status(400).json({ error: 'User ID mismatch.' });
      }

      // Ensure NEXT_PUBLIC_APP_URL is configured
      const appUrl = process.env.NEXT_PUBLIC_APP_URL;
      if (!appUrl) {
          console.error("CRITICAL: NEXT_PUBLIC_APP_URL environment variable is not set.");
          const configError = new Error("Application URL configuration error (NEXT_PUBLIC_APP_URL missing).");
           await logError('config_missing_app_url', configError, userIdFromToken, contextInfo);
          throw configError; // Throw to be caught by outer catch
      }

      // Create a Stripe Express account
      try {
          account = await stripe.accounts.create({
            type: "express",
            country: 'US', // Specify country or make dynamic
            email: userEmail || undefined, // Pass verified email if available
            capabilities: {
              card_payments: { requested: true },
              transfers: { requested: true }
            },
             business_type: 'individual', // Or 'company' - depends on your needs
            business_profile: {
                mcc: '5734', // Example MCC for Computer Software Stores, choose appropriate one
                url: appUrl, // Your application's URL
                product_description: 'Estimate and invoicing services for Craft Pro', // Describe your service
            },
            metadata: { userId: userIdFromToken } // Link Firebase UID in Stripe metadata
          });
          // Log activity
          await logStripeActivity(userIdFromToken, 'create_stripe_account', { accountId: account.id, email: userEmail });
      } catch (stripeAccError: any) {
          console.error("Stripe API Error (Account Creation):", stripeAccError);
          await logStripeError(stripeAccError, 'account-creation', userIdFromToken);
          throw new Error(`Stripe account creation failed: ${stripeAccError.message}`);
      }


      // Create an account link for onboarding
      let accountLink: Stripe.AccountLink;
      try {
          accountLink = await stripe.accountLinks.create({
            account: account.id,
            refresh_url: `${appUrl}/dashboard/settings?stripe_refresh=1`, // URL if link expires
            return_url: `${appUrl}/dashboard/settings?stripe_return=1`, // URL after successful onboarding
            type: "account_onboarding"
          });
          // Log activity
          await logStripeActivity(userIdFromToken, 'create_stripe_account_link', { accountId: account.id });
      } catch (stripeLinkError: any) {
          console.error("Stripe API Error (Account Link Creation):", stripeLinkError);
          await logStripeError(stripeLinkError, 'account-link-creation', userIdFromToken, account.id);
           // Attempt to deactivate the partially created account if link creation fails
           if (account) {
             try {
                 await stripe.accounts.update(account.id, { active: false });
                 await logStripeActivity(userIdFromToken, 'deactivate_stripe_account_on_link_fail', { accountId: account.id });
                 console.log(`Deactivated partially created Stripe account ${account.id} due to link failure.`);
             } catch (deactivationError: any) {
                 console.error(`Failed to deactivate partially created Stripe account ${account?.id}:`, deactivationError);
                 // Log this secondary error as well
                 await logStripeError(deactivationError, 'account-deactivation-on-link-fail', userIdFromToken, account.id);
             }
           }
          throw new Error(`Stripe account link creation failed: ${stripeLinkError.message}`);
      }

       if (!accountLink || !accountLink.url) {
          const noUrlError = new Error("Stripe did not return an account link URL.");
          await logError('stripe_no_account_link_url', noUrlError, userIdFromToken, { ...contextInfo, accountId: account.id });
          throw noUrlError;
       }

      // Return the onboarding URL
      res.status(200).json({ url: accountLink.url });

  } catch (err: any) {
    // General error handling for issues caught above or other unexpected errors
    console.error("Stripe Connect API error (Outer Catch):", err);
    // Log if not already logged in specific blocks
     if (!err.message?.includes('Stripe') && !err.message?.includes('Authentication failed') && !err.message?.includes('User ID mismatch') && !err.message?.includes('configuration error')) {
         await logError('stripe_connect_api_general', err, userIdFromToken, { ...contextInfo, accountId: account?.id });
     }
    res.status(500).json({ error: err.message || "Stripe connection failed" });
  }
}
