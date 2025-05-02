// components/PaymentOnboarding.tsx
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
}