// pages/api/stripe/create-login-link.ts
import Stripe from "stripe";
import { NextApiRequest, NextApiResponse } from "next";
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import admin auth

// Initialize Stripe with secret key
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error("CRITICAL: STRIPE_SECRET_KEY environment variable is not set.");
}
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, {
    apiVersion: '2023-08-16', // Use your desired API version
}) : null;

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

    // --- User Authentication ---
    const authorizationHeader = req.headers.authorization;
    if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: Missing or invalid Authorization header.' });
    }
    const token = authorizationHeader.split('Bearer ')[1];

    try {
        const adminApp = getFirebaseAdminApp();
        await getAdminAuth(adminApp).verifyIdToken(token); // Verify user token
        console.log("User authenticated successfully.");
    } catch (authError: any) {
        console.error("Stripe Login Link: Firebase token verification failed:", authError);
        return res.status(401).json({ error: `Authentication failed: ${authError.message}` });
    }
    // --- End User Authentication ---


    const { accountId } = req.body;

    if (!accountId || typeof accountId !== 'string') {
        return res.status(400).json({ error: "Missing or invalid Stripe account ID." });
    }

    try {
        console.log(`Creating login link for Stripe account: ${accountId}`);
        const loginLink = await stripe.accounts.createLoginLink(accountId);

        if (!loginLink || !loginLink.url) {
             throw new Error("Stripe did not return a login link URL.");
        }

        console.log(`Login link generated successfully for account: ${accountId}`);
        res.status(200).json({ url: loginLink.url });

    } catch (err: any) {
        console.error(`Error creating Stripe login link for account ${accountId}:`, err);
        res.status(500).json({ error: err.message || "Failed to create Stripe login link." });
    }
}
