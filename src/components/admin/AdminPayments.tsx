// src/components/admin/AdminPayments.tsx
"use client";
import { useState, useEffect } from 'react';
import { db, auth } from '@/lib/firebase/config'; // Import client SDK instances
import { collectionGroup, query, getDocs, Timestamp } from 'firebase/firestore'; // Import v9 functions
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'; // Import Card components
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton for loading
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'; // Import Alert for errors
import { AlertCircle, Loader2, DollarSign } from 'lucide-react'; // Import icons
import { LoadingErrorStates } from '../ui/LoadingErrorStates';
import { useAuthContext } from '@/contexts/auth-context'; // Import auth context

// Define the PaymentInfo interface based on the data model
interface PaymentInfo {
  id: string; // Add ID field (likely the user ID)
  stripeAccountId?: string;
  paypalMerchantId?: string;
  lastPayout?: Timestamp | Date; // Allow both types
  balance?: number;
  // We need the userId if the document ID isn't the userId itself
  // userId: string; // Add if not using user ID as document ID
}

export function AdminPayments() {
  const { user, loading: authLoading } = useAuthContext(); // Use auth context
  const [payments, setPayments] = useState<PaymentInfo[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(true);

  // TODO: Implement admin role check if necessary
  // const isAdmin = user?.customClaims?.role === 'admin'; // Example role check

  useEffect(() => {
    // Fetch payments only if user is loaded, authenticated, and potentially admin
    if (authLoading) return;
    if (!user) {
        setLoadingPayments(false);
      return;
    }
    // Add admin check if needed: if (!isAdmin) { setLoadingPayments(false); return; }
    if (!db) {
        setLoadingPayments(false);
      return;
    }
    setLoadingPayments(true);
    const fetchPayments = async () => {
      try {
        const paymentsQuery = query(collectionGroup(db, "payment_info")); // Query the collection group
        const snapshot = await getDocs(paymentsQuery);

        const fetchedPayments = snapshot.docs.map(doc => {
            const data = doc.data();
            // Extract user ID from the path (e.g., users/{userId}/payment_info)
            // Assuming the collection group path is like this
            const userId = doc.ref.parent.parent?.id;

            // Convert timestamp if it exists
            const convertTimestamp = (ts: any): Date | undefined => ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : undefined);

            return {
                id: userId || doc.id, // Use userId from path if available, else doc ID
                userId: userId || 'unknown', // Store the extracted userId
                stripeAccountId: data.stripeAccountId,
                paypalMerchantId: data.paypalMerchantId,
                lastPayout: convertTimestamp(data.lastPayout),
                balance: data.balance,
            } as PaymentInfo;
        });
          setPayments(fetchedPayments);
      } catch (err: any) {
        console.error("Error fetching payments:", err);

      } finally {
        setLoading(false);
      }
    };

    fetchPayments();

  }, [user, authLoading]); // Rerun on user or auth state change

  // TODO: Add Admin role check UI if necessary
  // if (!isAdmin && !authLoading) { return <Alert variant="destructive">Admin access required.</Alert>; }


    const isEmpty = payments.length === 0;
    const loading = loadingPayments || authLoading;

  return (
    <LoadingErrorStates loading={loading} empty={isEmpty} error={!user ? 'Authentication required' : undefined}>
        <div className="space-y-4">
            <h2 className="text-xl font-semibold">Admin Payment Overview</h2>
            {payments.map(payment => (
                <Card key={payment.id} className="shadow-sm">
                    <CardHeader>
                        {/* Assume payment.id is the userId here */}
                        <CardTitle className="text-base">User ID: {payment.id}</CardTitle>
                    </CardHeader>

      {payments.map(payment => (
        <Card key={payment.id} className="shadow-sm">
            <CardHeader>
                {/* Assume payment.id is the userId here */}
                <CardTitle className="text-base">User ID: {payment.id}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
                <p><span className="font-medium">Stripe Account:</span> {payment.stripeAccountId || 'Not Connected'}</p>
                <p><span className="font-medium">PayPal Merchant ID:</span> {payment.paypalMerchantId || 'Not Connected'}</p>
                <p><span className="font-medium">Last Payout:</span> {payment.lastPayout ? payment.lastPayout.toLocaleDateString() : 'N/A'}</p>
                <p className="flex items-center"><DollarSign className="h-4 w-4 mr-1 text-green-600"/> <span className="font-medium">Balance:</span> ${payment.balance?.toFixed(2) ?? '0.00'}</p>
                 {/* Add buttons for actions like 'Initiate Payout' if needed */}
            </CardContent>
        </Card>
      ))}

        </div>
    </LoadingErrorStates>
  );
}
