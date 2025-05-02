// components/StripeDashboardLink.tsx
"use client";
import { useAuthContext } from "@/contexts/auth-context"; // Use the correct context hook
import { useState } from 'react'; // Import useState for loading state
import { Button } from "@/components/ui/button"; // Assuming ShadCN button
import { toast } from "sonner"; // Using sonner for toasts
import { Loader2, ExternalLink } from "lucide-react"; // Import icons

export function StripeDashboardLink() {
  const { user } = useAuthContext(); // Use the correct context hook
  const [loading, setLoading] = useState(false);

  const openDashboard = async () => {
    // Ensure user and stripeAccountId exist before fetching
    const stripeAccountId = user?.stripeAccountId; // Get account ID from context

    if (!user) {
      toast.error("You must be logged in to access the Stripe dashboard.");
      return;
    }
    if (!stripeAccountId) {
      toast.error("Stripe account not connected or ID not found.");
      // Maybe guide user to connect Stripe first
      return;
    }

    setLoading(true);
    try {
        const token = await user.getIdToken(); // Get token for backend auth
        const response = await fetch("/api/stripe/create-login-link", { // Changed API endpoint name
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}` // Add auth token
            },
            body: JSON.stringify({ accountId: stripeAccountId }), // Send the account ID
        });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to create dashboard link.' }));
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }

      const { url } = await response.json();
      if (!url) {
        throw new Error("No dashboard URL received from server.");
      }
      // Open Stripe dashboard in a new tab/window
      window.open(url, "_blank", "noopener,noreferrer,width=1024,height=768");
      toast.info("Redirecting to Stripe Dashboard...");

    } catch (error: any) {
      console.error("Error creating Stripe login link:", error);
      toast.error(`Failed to open Stripe Dashboard: ${error.message}`);
    } finally {
        setLoading(false);
    }
  };

  return (
      <Button
        onClick={openDashboard}
        disabled={loading || !user?.stripeAccountId}
        variant="outline" // Consistent styling
      >
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}
          {loading ? "Connecting..." : "Stripe Dashboard"}
      </Button>
  );
}]>
    </content>
  </change>
  <change>
    <file>src/pages/api/stripe/create-login-link.ts</file>
    <description>Create API route to generate Stripe Express Dashboard login link.</description>
    <content><![CDATA[// pages/api/stripe/create-login-link.ts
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
}]>
    </content>
  </change>
  <change>
    <file>src/components/PaymentOnboarding.tsx</file>
    <description>Rename StripeOnboarding component to PaymentOnboarding for clarity and consistency.</description>
    <content><![CDATA[// components/PaymentOnboarding.tsx
"use client";
import { useAuthContext } from "@/contexts/auth-context"; // Use the correct context hook
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { Button } from "./ui/button"; // Import ShadCN Button
import { useToast } from "@/hooks/use-toast"; // Import toast
import { useState } from "react"; // For loading state
import { Loader2, LinkIcon } from "lucide-react"; // Import icons

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

if (!stripePublishableKey) {
    console.error("CRITICAL: NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set in .env.local");
    // Optionally display an error or disable the feature if the key is missing
}

// Load Stripe outside of the component to avoid recreating it on every render
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

// Renamed component from StripeOnboarding to PaymentOnboarding
export function PaymentOnboarding() {
  const { user } = useAuthContext(); // Use the correct auth context hook
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const startOnboarding = async () => {
    if (!user?.uid) {
       toast({ title: "Authentication Required", description: "Please log in.", variant: "destructive" });
      return;
    }
    if (!stripePromise) {
        toast({ title: "Stripe Error", description: "Stripe is not configured correctly.", variant: "destructive" });
        return;
    }

    setLoading(true);
    try {
        // Get ID token for backend authentication
        const token = await user.getIdToken();

        const response = await fetch("/api/stripe/create-account-link", {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // Send token for backend verification
            },
            body: JSON.stringify({ userId: user.uid }) // Send UID for linking
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({})); // Get error details if possible
            throw new Error(errorData.error || `Failed to initiate onboarding: ${response.statusText}`);
        }

        const { url } = await response.json();
        if (!url) {
             throw new Error("No onboarding URL received from server.");
        }
        // Open Stripe onboarding in a new window/tab
        window.open(url, "_blank", "noopener,noreferrer,width=500,height=800");
         toast({ title: "Redirecting to Stripe", description: "Complete the onboarding process in the new window." });

    } catch (error: any) {
      console.error("Error starting Stripe onboarding:", error);
      toast({ title: "Onboarding Error", description: error.message || "Could not connect to Stripe.", variant: "destructive" });
    } finally {
        setLoading(false);
    }
  };

  // Don't render Elements provider if Stripe isn't configured
  if (!stripePromise) {
     return <p className="text-sm text-destructive">Stripe payments are currently unavailable.</p>;
  }

  return (
    <Elements stripe={stripePromise}>
      <Button onClick={startOnboarding} disabled={loading || !user}>
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LinkIcon className="mr-2 h-4 w-4" />}
        {loading ? "Connecting..." : "Connect Stripe Account"}
      </Button>
    </Elements>
  );
}]>
    </content>
  </change>
  <change>
    <file>src/pages/api/stripe/dashboard-link.ts</file>
    <description>Delete unused API route `dashboard-link.ts` as the functionality is integrated into `create-login-link.ts`.</description>
    <content><![CDATA[
    