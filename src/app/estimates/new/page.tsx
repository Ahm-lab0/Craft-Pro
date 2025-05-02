// app/estimates/new/page.tsx
"use client"; // Required for client-side hooks
import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'; // Import layout
import { Input } from '@/components/ui/input'; // Import Input
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'; // Import Card
import { MaterialSearch } from '@/components/material-search'; // Import the material search component
import { Button } from '@/components/ui/button'; // Import Button
import { useToast } from '@/hooks/use-toast'; // Import useToast
import { runFlow } from '@genkit-ai/next/client'; // Import client-side runFlow (IF the flow is client-callable)
import { useGeoLocation } from '@/hooks/useGeoLocation'; // Import geolocation hook
import { Loader2, Search } from 'lucide-react'; // Import icons

// --- IMPORTANT ---
// Calling the syncMaterialsFlow directly from the client might not be ideal
// because it uses the Admin SDK and might expose sensitive logic or API keys.
// The recommended approach is to call the `/api/sync-materials` route,
// which handles the flow execution server-side.

// import { syncMaterialsFlow } from '@/lib/genkit/flows/material-sync'; // Direct import might not work/be secure


export default function NewEstimate() {
  // Use the geolocation hook to get user's location
  const { lat, lng, country, city, loading: geoLoading, error: geoError } = useGeoLocation();
  const [displayLocation, setDisplayLocation] = useState('Loading location...'); // For display

  const [syncLoading, setSyncLoading] = useState(false);
  const { toast } = useToast();

  // Update display location when geo data is available
  useEffect(() => {
    if (geoLoading) {
        setDisplayLocation('Detecting location...');
    } else if (geoError) {
        setDisplayLocation(`Error: ${geoError}`);
    } else if (city && country) {
        setDisplayLocation(`${city}, ${country}`);
    } else if (country) {
        setDisplayLocation(country);
    } else if (lat && lng) {
        setDisplayLocation(`Lat: ${lat.toFixed(2)}, Lng: ${lng.toFixed(2)}`);
    } else {
        setDisplayLocation('Location unavailable');
    }
  }, [lat, lng, country, city, geoLoading, geoError]);


   const handleRefreshPrices = async () => {
        // Ensure we have coordinates before attempting sync
        if (geoLoading || geoError || lat === null || lng === null) {
            toast({
                title: "Location Unavailable",
                description: "Cannot refresh prices without your current location.",
                variant: "destructive",
            });
            return;
        }

        setSyncLoading(true);
        toast({ title: "Sync Started", description: `Requesting price refresh for your location...` });
        try {
             // Call the API route (Recommended)
             const response = await fetch('/api/sync-materials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                // Send lat/lng in the request body
                body: JSON.stringify({ lat, lng }),
             });
             const result = await response.json();
             if (!response.ok) {
                 throw new Error(result.error || 'Sync request failed');
             }
             // Update toast message based on the new flow's output
             toast({ title: "Sync Successful", description: `Refreshed data for ${result.syncedCountries || 0} countries based on your location.` });

            // --- Direct Client Flow Call (Alternative - Less Secure) ---
            /*
            // Ensure syncMaterialsFlow is client-callable and secure
            const result = await runFlow(syncMaterialsFlow, { lat, lng }); // Pass lat/lng input
            toast({ title: "Sync Successful", description: `Refreshed ${result.syncedCountries || 0} countries.` });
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


  return (
     <DashboardLayout>
      <div className="container mx-auto py-8 space-y-6">
        <h1 className="text-3xl font-bold text-primary">Create New Estimate</h1>

        {/* Material Search Section */}
        <Card className="w-full max-w-2xl mx-auto">
          <CardHeader>
             <CardTitle className="flex items-center gap-2"><Search className="h-5 w-5 text-primary"/> Material Pricing Lookup</CardTitle>
             <CardDescription>
                Showing cached prices for: <span className="font-medium">{displayLocation}</span>. Refresh to update based on your current location.
             </CardDescription>
             {geoError && <p className="text-xs text-destructive mt-1">{geoError}</p>}
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Pass the determined country code (or a default) to MaterialSearch */}
            {/* MaterialSearch currently queries based on location string (e.g., 'US').
                Adjust MaterialSearch or the data structure if you want to query directly by lat/lng. */}
            <MaterialSearch location={country || 'US'} />
            <Button
                onClick={handleRefreshPrices}
                disabled={syncLoading || geoLoading || geoError || lat === null || lng === null}
                className="w-full sm:w-auto"
            >
                {syncLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {syncLoading ? "Refreshing..." : "Refresh Prices for My Location"}
            </Button>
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
