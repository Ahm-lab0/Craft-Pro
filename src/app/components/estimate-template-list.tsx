
// app/components/estimate-template-list.tsx
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { db, auth } from "@/lib/firebase/config"; // Corrected import path
import { collection, doc, onSnapshot, orderBy, query } from 'firebase/firestore'; // Import necessary Firestore functions

// Define a more specific type for the template and its items
interface EstimateTemplateItem {
  description: string;
  quantity: number;
  unitPrice: number; // Or unitCost if that's used in the form
  // Add other fields if they exist in your saved items
}

interface EstimateTemplate {
  id: string;
  name: string;
  items: EstimateTemplateItem[];
  createdAt: any; // Use 'any' or Firebase Timestamp type if imported
  // Add other fields if they exist in your template document
}

export function EstimateTemplateList({ onTemplateSelect }: { onTemplateSelect: (items: EstimateTemplateItem[]) => void }) {
  const [templates, setTemplates] = useState<EstimateTemplate[]>([]);
  const [loading, setLoading] = useState(true); // Add loading state
  const [error, setError] = useState<string | null>(null); // Add error state

  useEffect(() => {
    const uid = auth?.currentUser?.uid;
    if (!uid) {
        console.log("EstimateTemplateList: No user logged in.");
        setLoading(false);
        setTemplates([]); // Clear templates if no user
        return; // Exit if no user
    }
     if (!db) {
       console.error("EstimateTemplateList: Firestore DB not available.");
       setError("Database connection is not available.");
       setLoading(false);
       return; // Exit if DB not available
    }

    setLoading(true);
    setError(null);
    console.log(`EstimateTemplateList: Fetching templates for user ${uid}...`);

    // Construct the correct query reference
    const templatesCollectionRef = collection(db, "users", uid, "estimateTemplates");
    const q = query(templatesCollectionRef, orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedTemplates = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as EstimateTemplate)); // Cast to the defined type
      setTemplates(fetchedTemplates);
      setLoading(false);
      console.log(`EstimateTemplateList: Fetched ${fetchedTemplates.length} templates.`);
    }, (err) => {
       console.error("EstimateTemplateList: Error fetching templates:", err);
       setError("Failed to load templates.");
       setLoading(false);
    });

    // Cleanup function to unsubscribe from the listener when the component unmounts or user changes
    return () => {
        console.log("EstimateTemplateList: Unsubscribing from template listener.");
        unsubscribe();
    };
  }, [auth?.currentUser?.uid]); // Rerun effect if user changes

  if (loading) {
    return <p className="text-muted-foreground text-sm">Loading templates...</p>; // Show loading indicator
  }

  if (error) {
      return <p className="text-destructive text-sm">Error: {error}</p>; // Show error message
  }

  if (templates.length === 0) {
      return <p className="text-muted-foreground text-sm">No saved templates found.</p>;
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
