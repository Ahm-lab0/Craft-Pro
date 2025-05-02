// app/clients/[clientId]/page.tsx
"use client"; // Needs to be client component for hooks and form

import { useState, useEffect } from 'react';
import { doc, getDoc, Timestamp } from "firebase/firestore";
import { db, auth } from "@/lib/firebase/config"; // Import client SDK instances
import { ClientForm } from "../components/client-form"; // Import the form component
import { Skeleton } from "@/components/ui/skeleton"; // For loading state
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // For error state
import { AlertCircle, User } from 'lucide-react'; // Icons
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"; // Card components
import { useRouter } from 'next/navigation'; // To handle not found case client-side

// Define the Client interface matching Firestore structure
interface Client {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  company?: string;
  createdAt: Timestamp | Date; // Can be either type initially
  lastContacted: Timestamp | Date;
  notes?: string;
  linkedEstimates?: string[];
}

export default function ClientProfilePage({ params }: { params: { clientId: string } }) {
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const currentUser = auth?.currentUser; // Get current user
  const router = useRouter();

  useEffect(() => {
    const fetchClient = async () => {
      if (!currentUser?.uid) {
          setError("User not authenticated.");
          setLoading(false);
          return;
      }
      if (!db) {
          setError("Database connection not available.");
          setLoading(false);
          return;
      }

      setLoading(true);
      setError(null);
      try {
        const clientRef = doc(db, "users", currentUser.uid, "clients", params.clientId);
        const clientDoc = await getDoc(clientRef);

        if (!clientDoc.exists()) {
            setError("Client not found.");
            // Optionally redirect using router.push('/clients') or show not found component
        } else {
            // Ensure timestamps are converted to Date objects if needed by the form
            const data = clientDoc.data();
            const convertTimestamp = (ts: any): Date | undefined => ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : undefined);

           setClient({
             id: clientDoc.id,
             ...data,
             createdAt: convertTimestamp(data.createdAt) || new Date(), // Fallback for createdAt
             lastContacted: convertTimestamp(data.lastContacted) || new Date(), // Fallback for lastContacted
           } as Client); // Assert type after conversion
        }
      } catch (err: any) {
          console.error("Error fetching client:", err);
          setError("Failed to load client data.");
      } finally {
          setLoading(false);
      }
    };

    fetchClient();
  }, [params.clientId, currentUser?.uid]); // Refetch if clientId or user changes


  if (loading) {
    return (
        <div className="space-y-6 p-4 md:p-6">
            <Skeleton className="h-8 w-1/2" /> {/* Skeleton for title */}
             <Card>
                 <CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader>
                 <CardContent className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <div className="grid grid-cols-2 gap-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-10 w-32" />
                 </CardContent>
             </Card>
        </div>
    );
  }

  if (error) {
    return (
         <div className="p-4 md:p-6">
             <Alert variant="destructive">
                 <AlertCircle className="h-4 w-4" />
                 <AlertTitle>Error</AlertTitle>
                 <AlertDescription>{error}</AlertDescription>
             </Alert>
         </div>
    );
  }

   if (!client) {
      // Should be handled by the error state, but good failsafe
       return (
          <div className="p-4 md:p-6 text-center">
              <p>Client data could not be loaded.</p>
          </div>
       );
  }


  return (
    <div className="space-y-6 p-4 md:p-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
         <User className="h-6 w-6 text-primary"/> {client.name}
      </h1>
       <Card className="shadow-sm">
          <CardHeader>
              <CardTitle>Client Details</CardTitle>
               <CardDescription>Edit the client's information below.</CardDescription>
          </CardHeader>
          <CardContent>
             <ClientForm client={client} />
          </CardContent>
       </Card>
       {/* Add sections for linked estimates, notes history, etc. */}
    </div>
  );
}
