
// app/estimates/components/client-selector.tsx
"use client";
// Remove reactfire import
// import { useFirestoreCollectionData } from "reactfire";
import { query, collection, orderBy, onSnapshot, DocumentData, QueryDocumentSnapshot } from "firebase/firestore"; // Import onSnapshot
import { db, auth } from "@/lib/firebase/config"; // Import client SDK instances
import { Combobox } from "@/components/ui/combobox"; // Assuming Combobox component exists
import { useState, useEffect } from "react"; // For managing state
import { Skeleton } from "@/components/ui/skeleton"; // For loading state
import { Input } from "@/components/ui/input"; // For error state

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
  const [clients, setClients] = useState<ClientOption[]>([]); // State for clients
  const [loading, setLoading] = useState(true); // State for loading
  const [error, setError] = useState<string | null>(null); // State for error

  // Get the current user ID on mount
  useEffect(() => {
    const unsubscribeAuth = auth?.onAuthStateChanged(user => {
      const currentUid = user?.uid || null;
      setUserId(currentUid);
      if (!currentUid) {
          setLoading(false); // Stop loading if no user
          setClients([]); // Clear clients if user logs out
      }
      console.log("ClientSelector: Auth state changed, user ID:", currentUid);
    });
    return () => unsubscribeAuth?.(); // Cleanup auth listener
  }, []);

  // Fetch clients using onSnapshot when userId is available
  useEffect(() => {
    if (!userId || !db) {
      console.log("ClientSelector: Skipping fetch - no user ID or DB.");
      // Loading state is handled by the initial auth check
      return;
    }

    setLoading(true);
    setError(null);
    console.log(`ClientSelector: Setting up listener for clients of user ${userId}`);

    const clientsQuery = query(
        collection(db, "users", userId, "clients"),
        orderBy("name") // Order clients alphabetically by name
    );

    const unsubscribe = onSnapshot(clientsQuery, (querySnapshot) => {
        const fetchedClients = querySnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => ({
            id: doc.id,
            name: doc.data().name || 'Unnamed Client', // Add fallback
            company: doc.data().company,
            // ...(doc.data() as Omit<ClientOption, 'id'>), // Cast data, excluding id
        }));
        console.log(`ClientSelector: Received ${fetchedClients.length} clients.`);
        setClients(fetchedClients);
        setLoading(false);
        setError(null); // Clear error on successful fetch/update
    }, (err) => {
        console.error("Error fetching clients for selector:", err);
        setError("Failed to load clients.");
        setLoading(false);
        setClients([]); // Clear clients on error
    });

    // Cleanup Firestore listener on unmount or when userId changes
    return () => {
        console.log("ClientSelector: Cleaning up listener.");
        unsubscribe();
    };

  }, [userId]); // Rerun effect when userId changes

  // Prepare options for the Combobox
  const comboboxOptions = clients?.map(c => ({
    value: c.id,
    label: c.company ? `${c.name} (${c.company})` : c.name, // Display name (and company if exists)
  })) || [];

  if (loading) {
    // Show skeleton while loading
    return <Skeleton className="h-10 w-full" />;
  }

  if (error) {
     // Handle error state, maybe show a disabled input or error message
     console.error("Error loading clients for selector:", error);
     return <Input placeholder={`Error: ${error}`} disabled className="bg-destructive/10 border-destructive" />;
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
      loading={loading} // Pass loading state if Combobox supports it
    />
  );
}
