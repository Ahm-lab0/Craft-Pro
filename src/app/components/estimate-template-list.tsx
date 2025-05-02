
// app/components/estimate-template-list.tsx
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { db, auth } from "@/lib/firebase/config"; // Corrected import path
import { collection, doc, onSnapshot, orderBy, query, Timestamp } from 'firebase/firestore'; // Import necessary Firestore functions
import { Skeleton } from "@/components/ui/skeleton"; // For loading state
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"; // For error state
import { AlertCircle } from "lucide-react"; // Icon

// Define a more specific type for the template and its items
interface EstimateTemplateItem {
  description: string;
  quantity: number;
  unitPrice: number; // Or unitCost if that's used in the form
  // Add other fields if they exist in your saved items
  type?: 'MATERIAL' | 'LABOR' | 'COST' | 'UNKNOWN'; // Optional type
}

interface EstimateTemplate {
  id: string;
  name: string;
  items: EstimateTemplateItem[];
  createdAt: Timestamp | Date; // Allow Date or Timestamp
  userId: string; // Expect userId
  // Add other fields if they exist in your template document
}

export function EstimateTemplateList({ onTemplateSelect }: { onTemplateSelect: (items: EstimateTemplateItem[]) => void }) {
  const [templates, setTemplates] = useState<EstimateTemplate[]>([]);
  const [loading, setLoading] = useState(true); // Add loading state
  const [error, setError] = useState<string | null>(null); // Add error state
  const [userId, setUserId] = useState<string | null>(null);

  // Get current user ID
  useEffect(() => {
    const unsubscribeAuth = auth?.onAuthStateChanged(user => {
      const currentUid = user?.uid || null;
      setUserId(currentUid);
      if (!currentUid) {
          setLoading(false); // Stop loading if no user
          setTemplates([]); // Clear templates if user logs out
          setError("User not authenticated.");
      }
      console.log("EstimateTemplateList: Auth state changed, user ID:", currentUid);
    });
    return () => unsubscribeAuth?.(); // Cleanup auth listener
  }, []);

  useEffect(() => {
    if (!userId || !db) {
        // Don't query if user or db is not available
        if (!loading && !userId) setError("User not authenticated."); // Set error only if loading finished and still no user
        return;
    }

    setLoading(true);
    setError(null);
    console.log(`EstimateTemplateList: Setting up listener for templates of user ${userId}...`);

    // Construct the correct query reference
    const templatesCollectionRef = collection(db, "users", userId, "estimateTemplates");
    const q = query(templatesCollectionRef, orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      console.log(`EstimateTemplateList: Received snapshot with ${snapshot.docs.length} templates.`);
      const fetchedTemplates = snapshot.docs.map(doc => {
          const data = doc.data();
           // Helper to convert Timestamp to Date
           const convertTimestamp = (ts: any): Date => ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date());
           return {
                id: doc.id,
                name: data.name || 'Unnamed Template',
                items: data.items || [],
                createdAt: convertTimestamp(data.createdAt),
                userId: data.userId || userId, // Ensure userId is included
           } as EstimateTemplate; // Cast to the defined type
      });
      setTemplates(fetchedTemplates);
      setLoading(false);
      setError(null); // Clear error on success
    }, (err) => {
       console.error("EstimateTemplateList: Error fetching templates:", err);
       setError("Failed to load templates.");
       setLoading(false);
    });

    // Cleanup function to unsubscribe from the listener when the component unmounts or user changes
    return () => {
        console.log("EstimateTemplateList: Cleaning up listener.");
        unsubscribe();
    };
  }, [userId]); // Rerun effect if user changes

  if (loading) {
     return (
        <div className="space-y-2 border rounded-md p-4 shadow-sm bg-card max-h-60 overflow-y-auto">
            <h3 className="text-md font-semibold mb-2 text-card-foreground">Use Existing Template</h3>
            <Skeleton className="h-8 w-full rounded-md mb-2" />
            <Skeleton className="h-8 w-full rounded-md mb-2" />
            <Skeleton className="h-8 w-full rounded-md" />
        </div>
     );
  }

  if (error) {
      return (
          <div className="border rounded-md p-4 shadow-sm bg-card max-h-60 overflow-y-auto">
              <h3 className="text-md font-semibold mb-2 text-card-foreground">Use Existing Template</h3>
              <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
              </Alert>
          </div>
      );
  }

  if (templates.length === 0) {
      return (
          <div className="border rounded-md p-4 shadow-sm bg-card max-h-60 overflow-y-auto">
              <h3 className="text-md font-semibold mb-2 text-card-foreground">Use Existing Template</h3>
              <p className="text-muted-foreground text-sm text-center py-2">No saved templates found.</p>
          </div>
      );
  }

  return (
    <div className="space-y-2 border rounded-md p-4 shadow-sm bg-card max-h-60 overflow-y-auto">
      <h3 className="text-md font-semibold mb-2 text-card-foreground">Use Existing Template</h3>
      {templates.map(tpl => (
        <div key={tpl.id} className="border-b last:border-b-0 py-2 flex items-center justify-between gap-2">
          <span className="font-medium text-sm text-card-foreground truncate flex-grow">{tpl.name}</span>
          <Button size="sm" variant="outline" onClick={() => onTemplateSelect(tpl.items)}>
            Use
          </Button>
        </div>
      ))}
    </div>
  );
}
