// pages/api/stripe/create-login-link.ts
import Stripe from "stripe";
import { NextApiRequest, NextApiResponse } from "next";
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import admin auth
import { getFirestore } from 'firebase-admin/firestore'; // Import admin Firestore

// Initialize Stripe with secret key
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error("CRITICAL: STRIPE_SECRET_KEY environment variable is not set.");
}
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, {
    apiVersion: '2023-08-16', // Use your desired API version
}) : null;

// Function to log general Stripe errors to Firestore
async function logStripeError(error: any, userId?: string | null, accountId?: string | null) {
    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);
        await db.collection('errors').add({
            type: 'stripe',
            message: error.message || 'Unknown Stripe error',
            code: error.code,
            statusCode: error.statusCode,
            userId: userId || null,
            stripeAccountId: accountId || null, // Log the target account ID
            timestamp: new Date(),
            context: 'create-login-link',
            rawError: error.toString(),
        });
        console.log('Stripe error logged to Firestore.');
    } catch (logError) {
        console.error('Failed to log Stripe error to Firestore:', logError);
    }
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
    } catch (logError) {
        console.error(`Failed to log Stripe activity (${action}) for user ${userId}:`, logError);
    }
}


export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).end('Method Not Allowed');
    }

    // Ensure Stripe is initialized
    if (!stripe) {
        console.error("Stripe is not initialized. Missing STRIPE_SECRET_KEY.");
        return res.status(500).json({ error: "Stripe configuration error." });
    }

    let userIdFromToken: string | null = null;
    const { accountId } = req.body;

    if (!accountId || typeof accountId !== 'string') {
        return res.status(400).json({ error: "Missing or invalid Stripe account ID." });
    }

    try {
        // --- User Authentication ---
        const authorizationHeader = req.headers.authorization;
        if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Unauthorized: Missing or invalid Authorization header.' });
        }
        const token = authorizationHeader.split('Bearer ')[1];

        try {
            const adminApp = getFirebaseAdminApp();
            const decodedToken = await getAdminAuth(adminApp).verifyIdToken(token); // Verify user token
            userIdFromToken = decodedToken.uid; // Store user ID for logging
            console.log("User authenticated successfully:", userIdFromToken);
        } catch (authError: any) {
            console.error("Stripe Login Link: Firebase token verification failed:", authError);
            return res.status(401).json({ error: `Authentication failed: ${authError.message}` });
        }
        // --- End User Authentication ---

        console.log(`Creating login link for Stripe account: ${accountId}`);
        let loginLink: Stripe.LoginLink;
        try {
            // The createLoginLink method does not accept a redirect_url parameter directly.
            // Redirects are configured in your Stripe Connect settings.
            loginLink = await stripe.accounts.createLoginLink(accountId);
            // Log activity
            await logStripeActivity(userIdFromToken, 'create_stripe_login_link', { accountId: accountId });
        } catch(stripeError: any) {
            console.error(`Stripe API Error (Login Link Creation) for account ${accountId}:`, stripeError);
            await logStripeError(stripeError, userIdFromToken, accountId); // Log the error
            throw new Error(`Stripe login link creation failed: ${stripeError.message}`); // Re-throw
        }


        if (!loginLink || !loginLink.url) {
             throw new Error("Stripe did not return a login link URL.");
        }

        console.log(`Login link generated successfully for account: ${accountId}`);
        res.status(200).json({ url: loginLink.url });

    } catch (err: any) {
        console.error(`Error creating Stripe login link for account ${accountId} (Outer Catch):`, err);
         // Log if not already logged in specific block
        if (!err.message?.includes('Stripe')) {
            await logStripeError(err, userIdFromToken, accountId);
        }
        res.status(500).json({ error: err.message || "Failed to create Stripe login link." });
    }
}