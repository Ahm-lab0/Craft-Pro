// components/StripeConnectButton.tsx
"use client";
import { useAuthContext } from "@/contexts/auth-context"; // Adjusted import to useAuthContext
import { Button } from "@/components/ui/button"; // Using ShadCN button
import { LinkIcon } from "lucide-react"; // Using Lucide icon
import { useToast } from "@/hooks/use-toast"; // Import toast for feedback
import { useState } from "react"; // Import useState for loading state

export function StripeConnectButton() {
  const { user } = useAuthContext(); // Use existing context hook
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const startOnboarding = async () => {
    if (!user?.uid) {
      toast({ title: "Authentication Required", description: "Please log in to connect Stripe.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const token = await user.getIdToken(); // Get Firebase ID token for authentication
      const response = await fetch("/api/stripe/create-account-link", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`, // Add authentication token
        },
        // Pass user ID in the body if needed by the API, though auth token might be sufficient
        body: JSON.stringify({ userId: user.uid })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to create Stripe link.' }));
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }

      const { url } = await response.json();
      if (!url) {
        throw new Error("No onboarding URL received from server.");
      }
      // Open in a new tab/window for better UX
      window.open(url, "_blank", "noopener,noreferrer,width=500,height=800");
      toast({ title: "Redirecting to Stripe", description: "Complete the onboarding process in the new window." });
    } catch (error: any) {
      console.error('Error starting Stripe onboarding:', error);
      toast({
        title: "Stripe Connection Error",
        description: error.message || "Could not initiate Stripe onboarding.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={startOnboarding} disabled={loading || !user} variant="outline">
      <LinkIcon className="mr-2 h-4 w-4" />
      {loading ? "Connecting..." : "Connect Stripe Account"}
    </Button>
  );
}
