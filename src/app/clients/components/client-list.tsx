// app/clients/components/client-list.tsx
"use client";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"; // Import Card components
import { Button } from "@/components/ui/button";
import { useFirestoreCollectionData } from "reactfire"; // Using reactfire hook
import { db, auth } from "@/lib/firebase/config"; // Import client SDK instances
import { query, collection, orderBy, QuerySnapshot, DocumentData } from "firebase/firestore"; // Import Firestore functions
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert
import { AlertCircle, UserRoundPlus } from "lucide-react"; // Import icons

// Define the Client interface based on the Firestore structure
interface Client {
  id: string; // Added by idField option
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  company?: string;
  createdAt: any; // Consider using Timestamp or Date type
  lastContacted: any; // Consider using Timestamp or Date type
  notes?: string;
  linkedEstimates?: string[];
}

export function ClientList() {
  // Ensure currentUser is checked safely
  const currentUser = auth?.currentUser;
  const userId = currentUser?.uid;

  // Construct query only if userId is available
  // Default to a non-existent path (" ") if userId is not ready to prevent errors
  const clientsQuery = userId ? query(
    collection(db!, "users", userId, "clients"), // Use db! to assert it's defined (or handle undefined case)
    orderBy("lastContacted", "desc")
  ) : null; // Set query to null if userId is not available

  // Use the hook, passing the query or null
  // Conditionally call the hook based on clientsQuery
  const { status, data: clients } = useFirestoreCollectionData<Client>(
    clientsQuery!, // Use non-null assertion if you are sure clientsQuery is valid when hook runs
    {
      idField: "id", // Automatically adds document ID to the data as 'id'
    }
  );

  if (status === "loading") {
    return (
       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
         {[...Array(3)].map((_, i) => (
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

   if (status === "error") {
      return (
          <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error Loading Clients</AlertTitle>
              <AlertDescription>
                 Failed to load client data. Please check your connection or permissions.
              </AlertDescription>
          </Alert>
      );
   }

   if (!userId) {
      return (
          <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Authentication Error</AlertTitle>
              <AlertDescription>
                 Could not get user information. Please log in again.
              </AlertDescription>
          </Alert>
      );
   }

  if (clients?.length === 0) {
      return (
          <Card className="text-center p-6 shadow-md border-dashed">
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


  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {clients?.map((client) => (
        <Card key={client.id} className="p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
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
             {client.lastContacted?.toDate && <p className="text-xs mt-2">Last Contact: {client.lastContacted.toDate().toLocaleDateString()}</p>}
          </CardContent>
           <CardFooter className="p-0 mt-4 flex gap-2">
             <Button variant="outline" size="sm" asChild>
               <Link href={`/clients/${client.id}`}>View Details</Link>
             </Button>
             {/* Add Edit/Delete buttons if needed */}
           </CardFooter>
        </Card>
      ))}
    </div>
  );
}
