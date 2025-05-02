// src/components/StripeStatusBadge.tsx
"use client";
import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/config'; // Import db instance
import { Badge } from '@/components/ui/badge'; // Use ShadCN Badge
import { Skeleton } from '@/components/ui/skeleton'; // For loading state
import { Loader2, AlertCircle, CheckCircle, XCircle } from 'lucide-react'; // Icons

// Define possible Stripe statuses based on webhook handler logic
type StripeStatus = 'verified' | 'unverified' | 'action_required' | 'pending' | 'not-connected';

interface UserData {
  stripeStatus?: StripeStatus;
  stripeRequirements?: string[]; // Array of requirements
}

export function StripeStatusBadge({ userId }: { userId: string | undefined }) {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !db) {
      setError("User ID or database not available.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const userRef = doc(db, "users", userId);

    const unsubscribe = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as UserData;
        // Ensure stripeStatus matches the defined type or default
        const status = data?.stripeStatus && ['verified', 'unverified', 'action_required', 'pending'].includes(data.stripeStatus)
            ? data.stripeStatus
            : 'not-connected'; // Default if status is missing or invalid

        setUserData({
            stripeStatus: status,
            stripeRequirements: data?.stripeRequirements || []
        });
        setError(null); // Clear error on success
      } else {
        console.warn(`StripeStatusBadge: User document ${userId} not found.`);
        setError("User data not found.");
        setUserData({ stripeStatus: 'not-connected', stripeRequirements: [] }); // Set default state
      }
      setLoading(false);
    }, (err) => {
      console.error("Error fetching user data for Stripe status:", err);
      setError("Failed to load Stripe status.");
      setUserData(null);
      setLoading(false);
    });

    // Cleanup listener on unmount
    return () => unsubscribe();
  }, [userId]); // Rerun if userId changes

  if (loading) {
    return <Skeleton className="h-6 w-32 rounded-full" />; // Skeleton with wider width
  }

  if (error) {
    return (
      <Badge variant="destructive" title={error}>
         <AlertCircle className="h-3 w-3 mr-1" /> Error
      </Badge>
    );
  }

  const status: StripeStatus = userData?.stripeStatus || "not-connected";
  const requirements = userData?.stripeRequirements || [];

  // Determine badge variant and icon based on status
  let badgeVariant: "default" | "secondary" | "destructive" | "outline" = "secondary";
  let badgeText = "Stripe: Not Connected";
  let Icon = AlertCircle;

  switch (status) {
    case "verified":
      badgeVariant = "default"; // Primary (Teal)
      badgeText = "Stripe: Verified";
      Icon = CheckCircle;
      break;
    case "pending":
      badgeVariant = "secondary"; // Muted gray
      badgeText = "Stripe: Pending";
      Icon = Loader2; // Use Loader for pending
      break;
     case "action_required":
      badgeVariant = "destructive"; // Destructive (Red)
      badgeText = "Stripe: Action Required";
      Icon = AlertCircle;
      break;
     case "unverified":
      badgeVariant = "destructive"; // Destructive (Red)
      badgeText = "Stripe: Unverified";
      Icon = XCircle;
      break;
     case "not-connected":
    default:
        badgeVariant = "outline"; // Outline for not connected
        badgeText = "Stripe: Not Connected";
        Icon = XCircle; // Use X for not connected
      break;
  }

  return (
     <div className="flex items-center gap-2 flex-wrap">
      <Badge variant={badgeVariant} className={`capitalize text-xs font-normal ${status === 'verified' ? 'bg-green-100 text-green-800 border-green-200' : ''} ${status === 'unverified' || status === 'action_required' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : ''}`}>
          <Icon className={`h-3 w-3 mr-1 ${status === 'pending' ? 'animate-spin' : ''}`} />
          {badgeText}
      </Badge>
      {/* Display requirements only if status is action_required */}
      {status === 'action_required' && requirements.length > 0 && (
        <span className="text-xs text-muted-foreground italic">
          (Requires: {requirements.join(", ")})
        </span>
      )}
    </div>
  );
}
