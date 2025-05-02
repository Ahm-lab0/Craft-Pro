"use client";

import { useState, useEffect } from 'react';
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { EstimateCard } from "@/components/estimates/estimate-card";
import type { Quote } from '@/types/quote'; // Import the potentially updated Quote type
import { Button } from '@/components/ui/button';
import { PlusCircle, RefreshCw, WifiOff } from 'lucide-react'; // Removed Database icon
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"; // Import Card components
import { db } from '@/lib/firebase/config'; // Import Firestore instance
import { collection, getDocs, query, orderBy } from 'firebase/firestore'; // Import Firestore functions
import { useAuthContext } from '@/contexts/auth-context'; // Import auth context
import { useToast } from "@/hooks/use-toast";
import { callGenerateClientAcceptancePage } from '@/ai/client'; // Import GenAI client
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert
import { v4 as uuidv4 } from 'uuid'; // Import uuid for generating public token


export default function EstimatesPage() {
  // --- Restore Real Authentication ---
  const { user, loading: loadingAuth, emailVerified } = useAuthContext(); // Real auth context
  // --- END Restore Real Authentication ---

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState(true); // Renamed loading state
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const { toast } = useToast();
  const [generatingQRQuoteId, setGeneratingQRQuoteId] = useState<string | null>(null);
  const [qrCodes, setQrCodes] = useState<Record<string, string | null>>({}); // Store QR codes per quote ID
  const [initialFetchDone, setInitialFetchDone] = useState(false); // Track if initial fetch happened


  const fetchQuotes = async () => {
     if (!user) {
        console.log("Fetch skipped: No authenticated user.");
        setQuotes([]); // Ensure quotes are cleared if user logs out
        setLoadingQuotes(false);
        setInitialFetchDone(true); // Mark fetch as done even if skipped
        return;
     }
      if (!db) {
        console.error("Fetch skipped: Firestore DB instance is not available.");
        toast({ title: "Configuration Error", description: "Firestore is not initialized.", variant: "destructive" });
        setLoadingQuotes(false);
        setInitialFetchDone(true);
        return;
      }

    console.log(`Fetching quotes for user: ${user.uid}`);
    setLoadingQuotes(true);
    try {
       // Firestore offline persistence is enabled by default in config.ts

      const quotesCol = collection(db, 'users', user.uid, 'estimates'); // User-specific collection
      const q = query(quotesCol, orderBy('createdAt', 'desc'));
      const quoteSnapshot = await getDocs(q);

       const convertTimestamp = (timestamp: any): Date | null => {
         if (!timestamp) return null;
         if (timestamp instanceof Date) return timestamp; // Already a Date
         if (timestamp.toDate && typeof timestamp.toDate === 'function') {
           return timestamp.toDate(); // Convert Firestore Timestamp
         }
         return null; // Invalid timestamp format
      };

      const quotesList = quoteSnapshot.docs.map(doc => {
          const data = doc.data();
          const approvedAtDate: Date | null = convertTimestamp(data.clientApproval?.approvedAt);
          const createdAtDate: Date = convertTimestamp(data.createdAt) || new Date();
          const lastRemindedAtDate: Date | null = convertTimestamp(data.lastRemindedAt);

          // Map to the Quote type, including new fields with defaults
          return {
            id: doc.id,
            clientName: data.clientName || 'N/A',
            description: data.description || '',
            total: data.total || 0,
            status: data.status || 'draft',
            createdAt: createdAtDate,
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
            // Ensure publicToken is always a string, generate if missing (client-side helper)
             publicToken: data.publicToken || uuidv4(), // Generate UUID if missing
            // Handle new follow-up fields with defaults
            lastRemindedAt: lastRemindedAtDate,
            followUps: data.followUps && typeof data.followUps === 'object' ? {
                 enabled: typeof data.followUps.enabled === 'boolean' ? data.followUps.enabled : true,
                 intervalDays: typeof data.followUps.intervalDays === 'number' ? data.followUps.intervalDays : 3,
             } : {
                 enabled: true, intervalDays: 3
             },
          } as Quote;
      });
      setQuotes(quotesList);
      console.log(`Fetched ${quotesList.length} quotes.`);

       // Toast based on online status during fetch completion
       if (isOnline) {
         toast({ title: "Sync Complete", description: `${quotesList.length} estimates fetched from server.`, duration: 3000 });
       } else {
         toast({ title: "Offline Mode", description: `Displaying ${quotesList.length} cached estimates.`, duration: 3000 });
       }

    } catch (error: any) {
      console.error("Error fetching quotes: ", error);
       toast({
        title: "Error Fetching Estimates",
        description: `Could not load estimates: ${error.message}. Displaying placeholders if available.`,
        variant: "destructive",
      });
    } finally {
      setLoadingQuotes(false);
      setInitialFetchDone(true); // Mark initial fetch as complete
    }
  };

   // Handle QR Code generation
  const handleGenerateQR = async (quoteId: string) => {
    setGeneratingQRQuoteId(quoteId);
    setQrCodes(prev => ({ ...prev, [quoteId]: undefined })); // Reset previous QR if any
    try {
      // Find the specific quote to get its public token for the QR link
      // This assumes the token is needed to *generate* the link via the flow.
      // Adjust if the flow only needs the quoteId.
      const quote = quotes.find(q => q.id === quoteId);
      if (!quote?.publicToken) {
          // Optionally generate token here if missing, or rely on creation logic
          // For now, we'll assume the token exists or the flow handles it.
          console.warn(`Attempting QR generation for quote ${quoteId} which might be missing publicToken.`);
          // Consider adding logic here to generate/save token if missing before calling flow
          // Or ensure token is generated upon estimate creation/sending.
      }

      // Pass necessary data to the flow. If the flow only needs quoteId, simplify this.
      // The current client call only passes quoteId. Ensure the flow is designed accordingly.
      const result = await callGenerateClientAcceptancePage({ quoteId }); // Pass quoteId

      if (result.acceptancePageUrl) {
        setQrCodes(prev => ({ ...prev, [quoteId]: result.acceptancePageUrl }));
         toast({
          title: "QR Code Generated",
          description: `QR code ready for quote ID: ${quoteId}.`,
        });
      } else {
         throw new Error("No QR code URL returned.");
      }
    } catch (error: any) {
      console.error("Error generating QR code:", error);
      toast({
        title: "QR Generation Failed",
        description: error.message || `Could not generate QR code for quote ${quoteId}. Ensure the quote ID exists and Genkit is running.`,
        variant: "destructive",
      });
       setQrCodes(prev => ({ ...prev, [quoteId]: null })); // Indicate failure
    } finally {
      setGeneratingQRQuoteId(null);
    }
  };


  useEffect(() => {
     // Fetch quotes only when the user is authenticated and verified
     if (user && emailVerified) {
         console.log("User authenticated and verified, fetching quotes...");
         fetchQuotes();
     } else if (!loadingAuth) {
         // If auth loading is finished but user is not valid, clear data and stop loading indicator
         console.log("User not authenticated/verified or loading finished without user.");
         setQuotes([]);
         setLoadingQuotes(false);
         setInitialFetchDone(true);
     }

    // Listen to online/offline status
    const handleOnline = () => {
      setIsOnline(true);
      toast({ title: "Back Online", description: "Network connection restored. Attempting to sync data." });
      if (user && emailVerified) fetchQuotes(); // Re-fetch data when back online only if user is valid
    };
    const handleOffline = () => {
       setIsOnline(false);
       toast({ title: "Offline Mode Active", description: "Network connection lost. Using cached data.", variant: "default" });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user, emailVerified, loadingAuth]);


  // Combine loading states: Auth must finish loading first, then quote loading matters
  const isLoading = loadingAuth || (initialFetchDone && loadingQuotes);


  return (
    <DashboardLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-primary">Estimates</h1>
        <div className="flex gap-2">
          <Button
             variant="outline"
             size="icon"
             onClick={fetchQuotes}
             disabled={loadingAuth || loadingQuotes || !user || !emailVerified} // Disable if loading, or no valid user
             title={isOnline ? "Refresh Estimates" : "Cannot refresh while offline"}
           >
            <RefreshCw className={`h-4 w-4 ${loadingQuotes ? 'animate-spin' : ''}`} />
          </Button>
          <Button className="bg-accent hover:bg-accent/90 text-accent-foreground" disabled={!user || !emailVerified}>
            <PlusCircle className="mr-2 h-4 w-4" /> New Estimate
          </Button>
        </div>
      </div>

       {!isOnline && (
          <Alert variant="default" className="mb-4 bg-yellow-50 border-yellow-200 text-yellow-800 [&>svg]:text-yellow-600">
            <WifiOff className="h-4 w-4" />
            <AlertTitle>Offline Mode</AlertTitle>
            <AlertDescription>
             You are currently offline. Displaying cached data. Changes will sync automatically when you reconnect.
            </AlertDescription>
          </Alert>
        )}


      {isLoading ? (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
           {[...Array(3)].map((_, i) => (
             <Card key={i}>
              <CardHeader>
                  <Skeleton className="h-6 w-3/4 rounded-md" />
                  <Skeleton className="h-4 w-1/2 rounded-md mt-1" />
              </CardHeader>
              <CardContent>
                   <Skeleton className="h-4 w-full rounded-md mb-2" />
                   <Skeleton className="h-4 w-2/3 rounded-md mb-4" />
                   <div className="flex justify-between items-center">
                       <Skeleton className="h-8 w-1/4 rounded-md" />
                       <Skeleton className="h-6 w-1/4 rounded-full" />
                   </div>
              </CardContent>
               <CardFooter className="flex justify-end">
                    <Skeleton className="h-8 w-20 rounded-md" />
               </CardFooter>
             </Card>
           ))}
         </div>
      ) : !loadingAuth && !user ? (
           // This state should ideally be handled by DashboardLayout redirecting to login
            <Card className="text-center p-6 shadow-md">
              <CardHeader>
                <CardTitle>Not Logged In</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">Please log in to view your estimates.</p>
              </CardContent>
            </Card>
      ) : initialFetchDone && quotes.length === 0 ? (
           <Card className="text-center p-6 shadow-md border-dashed">
              <CardHeader>
                <CardTitle className="flex justify-center items-center text-muted-foreground">
                   {/* Removed Database icon */} No Estimates Found
                 </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">You haven't created any estimates yet, or none were found.</p>
                <Button className="bg-accent hover:bg-accent/90 text-accent-foreground">
                  <PlusCircle className="mr-2 h-4 w-4" /> Create Your First Estimate
                </Button>
              </CardContent>
            </Card>
        ) : initialFetchDone && quotes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quotes.map((quote) => (
            <EstimateCard
              key={quote.id}
              quote={quote}
              onGenerateQR={handleGenerateQR}
              qrCodeDataUri={qrCodes[quote.id]}
              isGeneratingQR={generatingQRQuoteId === quote.id}
              />
          ))}
        </div>
      ) : null /* Render nothing if still in initial loading phase */ }
    </DashboardLayout>
  );
}
