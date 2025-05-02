// app/estimates/components/client-selector.tsx
"use client";
import { useFirestoreCollectionData } from "reactfire";
import { query, collection, orderBy } from "firebase/firestore";
import { db, auth } from "@/lib/firebase/config"; // Import client SDK instances
import { Combobox } from "@/components/ui/combobox"; // Assuming Combobox component exists
import { useState, useEffect } from "react"; // For managing query enabled state
import { Skeleton } from "@/components/ui/skeleton"; // For loading state

// Define the structure for client data expected from Firestore
interface ClientOption {
  id: string;
  name: string;
  // Add other fields if needed for display (e.g., company)
  company?: string;
}

interface ClientSelectorProps {
  value?: string; // Current selected client ID
  onChange: (value: string) => void; // Callback when selection changes
}

export function ClientSelector({ value, onChange }: ClientSelectorProps) {
  const [userId, setUserId] = useState<string | null>(null);

  // Get the current user ID on mount
  useEffect(() => {
    const unsubscribe = auth?.onAuthStateChanged(user => {
      setUserId(user?.uid || null);
    });
    return () => unsubscribe?.(); // Cleanup auth listener
  }, []);

  // Construct the query only when userId is available
  const clientsQuery = userId && db
    ? query(
        collection(db, "users", userId, "clients"),
        orderBy("name") // Order clients alphabetically by name
      )
    : null; // Query is null if not ready

  // Fetch data using reactfire, conditionally based on clientsQuery
  const { status, data: clients } = useFirestoreCollectionData<ClientOption>(
    clientsQuery!, // Use non-null assertion as hook runs conditionally
    {
      idField: "id", // Add document ID as 'id' property
    }
  );

  // Prepare options for the Combobox
  const comboboxOptions = clients?.map(c => ({
    value: c.id,
    label: c.company ? `${c.name} (${c.company})` : c.name, // Display name (and company if exists)
  })) || [];

  if (status === "loading" || !userId) {
    // Show skeleton while loading or waiting for user ID
    return <Skeleton className="h-10 w-full" />;
  }

  if (status === "error") {
     // Handle error state, maybe show a disabled input or error message
     console.error("Error loading clients for selector.");
     return <Input placeholder="Error loading clients" disabled className="bg-destructive/10 border-destructive" />;
  }

  return (
    <Combobox
      options={comboboxOptions}
      value={value}
      onValueChange={onChange} // Pass the onChange handler directly
      placeholder="Select client..."
      searchPlaceholder="Search clients..." // Add search placeholder
      emptyPlaceholder="No clients found." // Add message for no results
      // Add aria-label for accessibility
      aria-label="Select a client"
    />
  );
}
