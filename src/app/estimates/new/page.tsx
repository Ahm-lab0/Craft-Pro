// app/estimates/new/page.tsx
"use client"; // Required for client-side hooks
import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'; // Import layout
import { Input } from '@/components/ui/input'; // Import Input
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'; // Import Card
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'; // Import Alert
import { AlertCircle, Search, Loader2 } from 'lucide-react'; // Import icons
import { MaterialSearch } from '@/components/material-search'; // Import the material search component
import { Button } from '@/components/ui/button'; // Import Button
import { useToast } from '@/hooks/use-toast'; // Import useToast
import { runFlow } from '@genkit-ai/next/client'; // Import client-side runFlow
// Note: Direct import of flows with 'use server' might not work client-side.
// If materialSyncFlow is server-only, it needs an API route wrapper.
// Assuming a client-callable version or placeholder for now.
// import { materialSyncFlow } from '@/lib/genkit/flows/material-sync'; // This import might fail if flow is server-only


export default function NewEstimate() {
  const [location, setLocation] = useState('US'); // Default location
  const [syncLoading, setSyncLoading] = useState(false);
  const { toast } = useToast();

   // --- Placeholder Function for Triggering Sync ---
   // In a real app, calling a server-only Genkit flow directly from the client isn't possible.
   // You'd typically create an API route (e.g., /api/sync-materials) that calls the flow server-side.
   const handleRefreshPrices = async () => {
        setSyncLoading(true);
        toast({ title: "Sync Started", description: `Requesting price refresh for location: ${location}...` });
        try {
             // --- METHOD 1: Call API Route (Recommended) ---
             const response = await fetch('/api/sync-materials', { // Example API route
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ location }),
             });
             const result = await response.json();
             if (!response.ok) {
                 throw new Error(result.error || 'Sync request failed');
             }
             toast({ title: "Sync Successful", description: `Refreshed ${result.syncedItems || 0} items for ${location}.` });

            // --- METHOD 2: Direct Client Flow Call (Requires flow to be client-callable - less common/secure for this use case) ---
            /*
            // Ensure materialSyncFlow is correctly imported and is client-callable
             const result = await runFlow(materialSyncFlow, { location }); // Pass location input
             toast({ title: "Sync Successful", description: `Refreshed ${result.syncedItems || 0} items for ${location}.` });
            */

        } catch (error: any) {
             console.error("Error triggering material sync:", error);
             toast({
                title: "Sync Failed",
                description: error.message || "Could not refresh local prices.",
                variant: "destructive",
             });
        } finally {
            setSyncLoading(false);
        }
   };
   // --- End Placeholder ---


  return (
     <DashboardLayout>
      <div className="container mx-auto py-8 space-y-6">
        <h1 className="text-3xl font-bold text-primary">Create New Estimate</h1>

        {/* Material Search Section */}
        <Card className="w-full max-w-2xl mx-auto">
          <CardHeader>
             <CardTitle className="flex items-center gap-2"><Search className="h-5 w-5 text-primary"/> Material Pricing Lookup</CardTitle>
             <CardDescription>Search for cached material prices by location.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end gap-2">
               <div className="flex-grow">
                 <label htmlFor="location-input" className="block text-sm font-medium text-muted-foreground mb-1">Location</label>
                 <Input
                   id="location-input"
                   placeholder="Enter location (e.g., US, CA-ON)"
                   value={location}
                   onChange={(e) => setLocation(e.target.value)}
                   className="bg-background w-full sm:w-40" // Adjust width
                 />
               </div>
               {/* Button to trigger sync */}
               <Button onClick={handleRefreshPrices} disabled={syncLoading || !location.trim()}>
                    {syncLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {syncLoading ? "Refreshing..." : "Refresh Local Prices"}
                </Button>
            </div>
            {/* Pass the dynamic location to MaterialSearch */}
            <MaterialSearch location={location} />
          </CardContent>
        </Card>

        {/* Add other estimate creation form components here */}
        {/* Example:
        <Card>
            <CardHeader><CardTitle>Estimate Details</CardTitle></CardHeader>
            <CardContent>
                // Your form fields for client name, description, etc.
            </CardContent>
        </Card>
        */}

      </div>
    </DashboardLayout>
  );
}
