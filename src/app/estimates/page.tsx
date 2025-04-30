
"use client";

import { useState, useEffect } from 'react';
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { EstimateCard } from "@/components/estimates/estimate-card";
import type { Quote } from '@/types/quote';
import { Button } from '@/components/ui/button';
import { PlusCircle, RefreshCw } from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton
import { db } from '@/lib/firebase/config'; // Import Firestore instance
import { collection, getDocs, query, orderBy, enableNetwork, disableNetwork } from 'firebase/firestore'; // Import Firestore functions
import { useAuthContext } from '@/contexts/auth-context'; // Import auth context
import { useToast } from "@/hooks/use-toast";
import { callGenerateClientAcceptancePage } from '@/ai/client'; // Import GenAI client


// Placeholder quotes - replace with actual Firestore data fetching
const placeholderQuotes: Quote[] = [
  { id: '1', clientName: 'Alice Johnson', description: 'Kitchen remodel - cabinets, countertop, backsplash.', total: 15000, status: 'sent', createdAt: new Date(2023, 10, 15) },
  { id: '2', clientName: 'Bob Williams', description: 'Bathroom renovation - new shower, vanity, flooring.', total: 8500, status: 'accepted', createdAt: new Date(2023, 10, 20) },
  { id: '3', clientName: 'Charlie Brown', description: 'Deck construction - 12x16 composite deck.', total: 12000, status: 'draft', createdAt: new Date(2023, 11, 1) },
   { id: '4', clientName: 'Diana Prince', description: 'Roof replacement - architectural shingles.', total: 18000, status: 'rejected', createdAt: new Date(2023, 9, 5) },
];

export default function EstimatesPage() {
  const { user } = useAuthContext(); // Get authenticated user
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const { toast } = useToast();
  const [generatingQRQuoteId, setGeneratingQRQuoteId] = useState<string | null>(null);
  const [qrCodes, setQrCodes] = useState<Record<string, string | null>>({}); // Store QR codes per quote ID


  const fetchQuotes = async () => {
     if (!user) return; // Don't fetch if not logged in
    setLoading(true);
    try {
       // TODO: Implement offline handling with Hive/local storage as primary source
       // For now, directly fetches from Firestore with offline persistence enabled by default

      // Attempt to enable network for fetching, will work if online
      // Note: Firebase JS SDK handles offline persistence automatically.
      // Explicit enable/disableNetwork might be useful for more complex scenarios
      // but isn't strictly required for basic offline reads/writes.
      // try { await enableNetwork(db); } catch (e) { console.warn("Could not enable network, likely offline:", e); }

      const quotesCol = collection(db, 'users', user.uid, 'estimates'); // User-specific collection
      const q = query(quotesCol, orderBy('createdAt', 'desc'));
      const quoteSnapshot = await getDocs(q);
      const quotesList = quoteSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
         createdAt: doc.data().createdAt.toDate(), // Convert Timestamp to Date
      })) as Quote[];
      setQuotes(quotesList);

       // if (isOnline) {
      //   toast({ title: "Sync Complete", description: "Estimates fetched from server." });
      // } else {
      //   toast({ title: "Offline Mode", description: "Displaying cached estimates." });
      // }

    } catch (error) {
      console.error("Error fetching quotes: ", error);
       toast({
        title: "Error Fetching Estimates",
        description: "Could not load estimates. Displaying placeholders.",
        variant: "destructive",
      });
      setQuotes(placeholderQuotes); // Fallback to placeholders on error
    } finally {
      setLoading(false);
       // Optionally disable network again if managing connectivity manually
       // try { await disableNetwork(db); } catch (e) { console.warn("Could not disable network:", e); }
    }
  };

   // Handle QR Code generation
  const handleGenerateQR = async (quoteId: string) => {
    setGeneratingQRQuoteId(quoteId);
    setQrCodes(prev => ({ ...prev, [quoteId]: undefined })); // Reset previous QR if any
    try {
      const result = await callGenerateClientAcceptancePage({ quoteId });
      if (result.acceptancePageUrl) {
        setQrCodes(prev => ({ ...prev, [quoteId]: result.acceptancePageUrl }));
         toast({
          title: "QR Code Generated",
          description: `QR code ready for quote ID: ${quoteId}.`,
        });
      } else {
         throw new Error("No QR code URL returned.");
      }
    } catch (error) {
      console.error("Error generating QR code:", error);
      toast({
        title: "QR Generation Failed",
        description: `Could not generate QR code for quote ${quoteId}.`,
        variant: "destructive",
      });
       setQrCodes(prev => ({ ...prev, [quoteId]: null })); // Indicate failure
    } finally {
      setGeneratingQRQuoteId(null);
    }
  };


  useEffect(() => {
     if (user) { // Only fetch if user is logged in
      fetchQuotes();
    } else {
        setLoading(false); // If no user, stop loading
        setQuotes([]); // Clear quotes if logged out
    }

    // Listen to online/offline status
    const handleOnline = () => {
      setIsOnline(true);
      toast({ title: "Back Online", description: "Attempting to sync data." });
      fetchQuotes(); // Re-fetch data when back online
    };
    const handleOffline = () => {
       setIsOnline(false);
       toast({ title: "Offline Mode", description: "Network connection lost. Using cached data." });
       // Data is already cached by Firestore offline persistence
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user]); // Re-run effect when user state changes

  return (
    <DashboardLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-primary">Estimates</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={fetchQuotes} disabled={loading || !isOnline} title="Refresh Estimates">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <PlusCircle className="mr-2 h-4 w-4" /> New Estimate
          </Button>
        </div>
      </div>

       {!isOnline && (
         <div className="mb-4 p-3 bg-yellow-100 border border-yellow-300 text-yellow-800 rounded-md text-sm">
            You are currently offline. Displaying cached data. Changes will sync when you reconnect.
          </div>
        )}


      {loading ? (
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
      ) : quotes.length === 0 ? (
           <Card className="text-center p-6 shadow-md">
              <CardHeader>
                <CardTitle>No Estimates Found</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">You haven't created any estimates yet.</p>
                <Button className="bg-accent hover:bg-accent/90 text-accent-foreground">
                  <PlusCircle className="mr-2 h-4 w-4" /> Create Your First Estimate
                </Button>
              </CardContent>
            </Card>
        ) : (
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
      )}
    </DashboardLayout>
  );
}

