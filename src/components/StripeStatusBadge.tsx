// src/components/StripeStatusBadge.tsx
"use client";
import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/config'; // Import db instance
import { Badge } from '@/components/ui/badge'; // Use ShadCN Badge
import { Skeleton } from '@/components/ui/skeleton'; // For loading state
import { Loader2, AlertCircle, CheckCircle, XCircle } from 'lucide-react'; // Icons

interface UserData {
  stripeStatus?: 'verified' | 'unverified' | 'pending' | 'action_required'; // Add more possible statuses
  // Other user fields might be present but are not needed here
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
        setUserData(docSnap.data() as UserData);
        setError(null); // Clear error on success
      } else {
        console.warn(`StripeStatusBadge: User document ${userId} not found.`);
        setError("User data not found.");
        setUserData(null);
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
    return <Skeleton className="h-6 w-24 rounded-full" />;
  }

  if (error) {
    return (
      <Badge variant="destructive" title={error}>
         <AlertCircle className="h-3 w-3 mr-1" /> Error
      </Badge>
    );
  }

  const status = userData?.stripeStatus || "unverified"; // Default to unverified if status is missing
  let badgeVariant: "default" | "secondary" | "destructive" | "outline" = "secondary";
  let badgeText = "Stripe: Unknown";
  let Icon = AlertCircle;

  switch (status) {
    case "verified":
      badgeVariant = "default"; // Use primary color for verified
      badgeText = "Stripe: Verified";
      Icon = CheckCircle;
      break;
    case "pending":
      badgeVariant = "secondary";
      badgeText = "Stripe: Pending";
      Icon = Loader2; // Use Loader for pending
      break;
     case "action_required":
      badgeVariant = "destructive";
      badgeText = "Stripe: Action Required";
      Icon = AlertCircle;
      break;
     case "unverified":
    default:
      badgeVariant = "destructive";
      badgeText = "Stripe: Unverified";
      Icon = XCircle;
      break;
  }

  return (
    <Badge variant={badgeVariant} className="capitalize text-xs font-normal">
      <Icon className={`h-3 w-3 mr-1 ${status === 'pending' ? 'animate-spin' : ''}`} />
      {badgeText}
    </Badge>
  );
}
