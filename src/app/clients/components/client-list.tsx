
// app/clients/components/client-list.tsx
"use client";
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { db, auth } from "@/lib/firebase/config"; // Import client SDK instances
import {
  query,
  collection,
  orderBy,
  limit,
  startAfter,
  getDocs,
  DocumentData,
  QueryDocumentSnapshot,
  Timestamp, // Import Timestamp for type definition
  onSnapshot // Import onSnapshot for real-time updates
} from "firebase/firestore";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, UserRoundPlus, Loader2 } from "lucide-react"; // Import icons

// Define the Client interface based on the Firestore structure
interface Client {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  company?: string;
  createdAt: Timestamp | Date; // Allow both types
  lastContacted: Timestamp | Date; // Allow both types
  notes?: string;
  linkedEstimates?: string[];
}

const PAGE_SIZE = 9; // Number of clients to load per page

export function ClientList() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Get current user ID
  useEffect(() => {
      const unsubscribeAuth = auth?.onAuthStateChanged(user => {
          const currentUid = user?.uid || null;
          setUserId(currentUid);
          if (!currentUid) {
              setLoading(false); // Stop loading if no user
              setClients([]); // Clear clients if user logs out
              setHasMore(false);
          }
          console.log("ClientList: Auth state changed, user ID:", currentUid);
      });
      return () => unsubscribeAuth?.(); // Cleanup auth listener
  }, []);

  // Function to fetch clients, handling pagination
  const fetchClients = useCallback(async (loadMore = false) => {
    if (!userId || !db) {
      setError("User not authenticated or database unavailable.");
      setLoading(false);
      setLoadingMore(false);
      setHasMore(false);
      return;
    }

    if (!loadMore) {
      setLoading(true); // Full loading state only on initial fetch
      setLastVisible(null);
      setHasMore(true);
    } else {
      setLoadingMore(true); // Indicate loading more items
    }
    setError(null);

    try {
      // Base query
      let clientsQuery = query(
        collection(db, "users", userId, "clients"),
        orderBy("lastContacted", "desc"), // Order by last contacted
        limit(PAGE_SIZE)
      );

      // If loading more, start after the last visible document
      if (loadMore && lastVisible) {
        clientsQuery = query(
          collection(db, "users", userId, "clients"),
          orderBy("lastContacted", "desc"),
          startAfter(lastVisible),
          limit(PAGE_SIZE)
        );
      }

      console.log(`ClientList: Fetching clients for user ${userId}, loadMore: ${loadMore}`);
      const documentSnapshots = await getDocs(clientsQuery);
      console.log(`ClientList: Fetched ${documentSnapshots.docs.length} documents.`);

      const newClients = documentSnapshots.docs.map(doc => {
          const data = doc.data();
          // Helper to safely convert timestamp
          const convertTimestamp = (ts: any): Date => ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date());
          return {
            id: doc.id,
            ...data,
            createdAt: convertTimestamp(data.createdAt),
            lastContacted: convertTimestamp(data.lastContacted),
          } as Client;
      });

      setClients(prevClients => loadMore ? [...prevClients, ...newClients] : newClients);

      // Update lastVisible for the next fetch
      const lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - 1];
      setLastVisible(lastDoc);

      // Check if there are potentially more documents
      setHasMore(documentSnapshots.docs.length === PAGE_SIZE);

    } catch (err: any) {
      console.error("Error fetching clients:", err);
      setError("Failed to load client data. Please check your connection or permissions.");
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [userId, lastVisible]); // Dependency array includes userId and lastVisible

  // Initial fetch on mount or when userId changes
  useEffect(() => {
    if (userId) {
        console.log("ClientList: User ID available, performing initial fetch.");
        fetchClients(false); // Initial fetch
    } else {
        console.log("ClientList: User ID not available, skipping initial fetch.");
        setLoading(false); // Stop loading if no user
        setClients([]);
        setHasMore(false);
    }
  }, [userId, fetchClients]); // Trigger initial fetch when userId is available

  // Render Loading Skeleton
  if (loading && clients.length === 0) { // Show skeleton only on initial load
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(PAGE_SIZE)].map((_, i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-5 w-3/4 mb-1" />
            <Skeleton className="h-4 w-1/2 mb-4" />
            <Skeleton className="h-4 w-full mb-1" />
            <Skeleton className="h-4 w-2/3" />
            <div className="mt-4 flex gap-2">
              <Skeleton className="h-8 w-16 rounded-md" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  // Render Error State
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Clients</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

   // Render No Clients State
   if (!loading && clients.length === 0) {
      return (
          <Card className="text-center p-6 shadow-md border-dashed md:col-span-2 lg:col-span-3">
              <CardHeader>
                  <CardTitle className="flex justify-center items-center text-muted-foreground">
                      No Clients Found
                  </CardTitle>
              </CardHeader>
              <CardContent>
                  <p className="text-muted-foreground mb-4">You haven't added any clients yet.</p>
                  <Button asChild>
                      <Link href="/clients/new"><UserRoundPlus className="mr-2 h-4 w-4"/> Add Your First Client</Link>
                  </Button>
              </CardContent>
          </Card>
      );
   }


  // Render Client List and Load More Button
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clients.map((client) => (
          <Card key={client.id} className="p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col justify-between">
             <div>
                <CardHeader className="p-0 mb-2">
                  <CardTitle className="text-lg">{client.name}</CardTitle>
                  {client.company && (
                      <CardDescription>{client.company}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="p-0 text-sm text-muted-foreground space-y-1">
                  {client.email && <p><span className="font-medium">Email:</span> {client.email}</p>}
                  {client.phone && <p><span className="font-medium">Phone:</span> {client.phone}</p>}
                  {client.address && <p><span className="font-medium">Address:</span> {client.address}</p>}
                  {client.lastContacted instanceof Date && (
                     <p className="text-xs mt-2">Last Contact: {client.lastContacted.toLocaleDateString()}</p>
                  )}
                </CardContent>
             </div>
             <CardFooter className="p-0 mt-4 flex gap-2 justify-end">
               <Button variant="outline" size="sm" asChild>
                 <Link href={`/clients/${client.id}`}>View Details</Link>
               </Button>
             </CardFooter>
          </Card>
        ))}
      </div>

      {hasMore && (
        <div className="mt-6 text-center">
          <Button
            onClick={() => fetchClients(true)}
            disabled={loadingMore}
            variant="outline"
          >
            {loadingMore ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {loadingMore ? "Loading..." : "Load More Clients"}
          </Button>
        </div>
      )}
    </>
  );
}
