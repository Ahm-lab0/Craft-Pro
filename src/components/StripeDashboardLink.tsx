// components/StripeDashboardLink.tsx
"use client";
import { useAuthContext } from "@/contexts/auth-context"; // Adjusted import
import { useState } from 'react'; // Import useState
import { Button } from "@/components/ui/button"; // Assuming ShadCN button
import { toast } from "sonner"; // Using sonner for toasts
import { Loader2, ExternalLink } from "lucide-react"; // Import icons

export function StripeDashboardLink() {
  const { user } = useAuthContext(); // Use the correct context hook
  const [loading, setLoading] = useState(false);

  const openDashboard = async () => {
    // Ensure user and stripeAccountId exist before fetching
    const stripeAccountId = user?.stripeAccountId; // Assuming stripeAccountId is stored on user object or fetched separately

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
        const response = await fetch("/api/stripe/create-login-link", {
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
      window.open(url, "_blank", "noopener,noreferrer"); // Open in new tab
      toast.info("Redirecting to Stripe Dashboard...");

    } catch (error: any) {
      console.error("Error creating Stripe login link:", error);
      toast.error(`Failed to open Stripe Dashboard: ${error.message}`);
    } finally {
        setLoading(false);
    }
  };

  // Optionally hide button if user or account ID is missing
  // if (!user?.stripeAccountId) {
  //    return <p className="text-sm text-muted-foreground">Connect Stripe to manage payouts.</p>;
  // }

  return (
      <Button onClick={openDashboard} disabled={loading || !user?.stripeAccountId} variant="outline">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}
          {loading ? "Connecting..." : "Stripe Dashboard"}
      </Button>
  );
}

// Note: You'll need a way to get the user's `stripeAccountId`.
// This might involve fetching the user's profile/settings data from Firestore
// where the ID was stored after onboarding. The `useAuthContext` might need
// to be extended or another context/hook used to provide this data.
