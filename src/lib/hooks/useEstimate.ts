// src/lib/hooks/useEstimate.ts
'use client';

import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase/config'; // Import db and auth
import type { Quote } from '@/types/quote'; // Import Quote type

interface UseEstimateState {
  estimate: Quote | null;
  loading: boolean;
  error: Error | null;
}

export function useEstimate(estimateId: string): UseEstimateState {
  const [estimate, setEstimate] = useState<Quote | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Get current user ID
  useEffect(() => {
    const unsubscribeAuth = auth?.onAuthStateChanged((user) => {
      setUserId(user?.uid || null);
      if (!user) {
        setLoading(false); // Stop loading if no user
        setEstimate(null); // Clear estimate if user logs out
        setError(new Error("User not authenticated"));
      }
    });
    return () => unsubscribeAuth?.();
  }, []);

  // Fetch estimate data when user ID and estimate ID are available
  useEffect(() => {
    if (!userId || !estimateId || !db) {
      setLoading(false); // Ensure loading stops if prerequisites are not met
       // Only set error if userId is null after auth check, otherwise might be transient
      if (userId === null && !auth?.currentUser) {
         setError(new Error("Cannot fetch estimate: User not available or DB not configured."));
      } else if (!db) {
         setError(new Error("Cannot fetch estimate: Database not configured."));
      } else if (!estimateId) {
          setError(new Error("Cannot fetch estimate: Estimate ID is missing."));
      }
      return; // Don't proceed if no user, ID, or db
    }

    setLoading(true);
    setError(null);

    const estimateRef = doc(db, 'users', userId, 'estimates', estimateId);

    const unsubscribe = onSnapshot(
      estimateRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Convert Firestore Timestamps to Dates
           let approvedAtDate: Date | null = null;
           if (data.clientApproval?.approvedAt?.toDate) {
               approvedAtDate = data.clientApproval.approvedAt.toDate();
           } else if (data.clientApproval?.approvedAt instanceof Date) {
               approvedAtDate = data.clientApproval.approvedAt;
           }

          const fetchedEstimate: Quote = {
            id: docSnap.id,
            clientName: data.clientName || 'N/A',
            description: data.description || '',
            total: typeof data.total === 'number' ? data.total : 0,
            status: data.status || 'draft',
            createdAt: data.createdAt?.toDate() || new Date(),
            items: data.items || [],
             clientApproval: data.clientApproval ? {
                 status: data.clientApproval.status || 'pending',
                 approvedAt: approvedAtDate,
                 clientName: data.clientApproval.clientName || '',
                 clientComment: data.clientApproval.clientComment || null,
                 clientSignatureUrl: data.clientApproval.clientSignatureUrl || null,
             } : {
                 status: 'pending', approvedAt: null, clientName: '', clientComment: null, clientSignatureUrl: null
             },
             publicToken: data.publicToken || undefined,
          };
          setEstimate(fetchedEstimate);
          setError(null); // Clear previous errors on successful fetch
        } else {
          setEstimate(null);
          setError(new Error(`Estimate with ID ${estimateId} not found for user ${userId}.`));
        }
        setLoading(false);
      },
      (err) => {
        console.error(`Error fetching estimate ${estimateId}:`, err);
        setError(err instanceof Error ? err : new Error('An unknown error occurred fetching the estimate.'));
        setEstimate(null);
        setLoading(false);
      }
    );

    // Cleanup function to unsubscribe from the listener
    return () => unsubscribe();
  }, [estimateId, userId]); // Dependencies: rerun if estimateId or userId changes

  return { estimate, loading, error };
}
