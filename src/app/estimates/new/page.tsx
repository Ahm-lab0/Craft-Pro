// app/estimates/new/page.tsx
"use client"; // Required for client-side hooks
import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'; // Import layout
import { Input } from '@/components/ui/input'; // Import Input
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'; // Import Card
import { MaterialSearch } from '@/components/material-search'; // Import the material search component
import { Button } from '@/components/ui/button'; // Import Button
import { useToast } from '@/hooks/use-toast'; // Import useToast
import { runFlow } from '@genkit-ai/next/client'; // Import client-side runFlow
// Remove useGeoLocation as we now use manual input
// import { useGeoLocation } from '@/hooks/useGeoLocation';
import { Loader2, Search, MapPin } from 'lucide-react'; // Import icons
import { ManualLocationInput } from "@/components/manual-location-input"; // Import manual location input

// --- IMPORTANT ---
// Calling the syncMaterialsFlow directly from the client might not be ideal
// because it uses the Admin SDK and might expose sensitive logic or API keys.
// The recommended approach is to call the `/api/sync-materials` route,
// which handles the flow execution server-side.

// import { syncMaterialsFlow } from '@/lib/genkit/flows/material-sync'; // Direct import might not work/be secure


export default function NewEstimate() {
  // Removed useGeoLocation hook
  // const { lat, lng, country, city, loading: geoLoading, error: geoError } = useGeoLocation();
  const [userLocation, setUserLocation] = useState('US'); // State for user-provided location, default to 'US'
  const [displayLocation, setDisplayLocation] = useState('US (Default)'); // For display

  const [syncLoading, setSyncLoading] = useState(false);
  const { toast } = useToast();

  // Update display location when userLocation changes
  useEffect(() => {
    setDisplayLocation(userLocation || 'Not Set');
  }, [userLocation]);


   const handleRefreshPrices = async () => {
        // Location is now based on userLocation state
        if (!userLocation) {
            toast({
                title: "Location Missing",
                description: "Please set a location to refresh prices.",
                variant: "destructive",
            });
            return;
        }

        setSyncLoading(true);
        toast({ title: "Sync Started", description: `Requesting price refresh for ${userLocation}...` });
        try {
             // Call the API route (Recommended)
             const response = await fetch('/api/sync-materials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                // Send location string instead of lat/lng
                // The API route /api/sync-materials needs to be updated to accept 'location' string
                // OR the Genkit flow needs updating to handle a location string (less ideal for 2050 API)
                // --- TODO: Update API/Flow to accept location string OR revert to lat/lng if preferred ---
                // For now, assuming API is updated to handle a location string:
                body: JSON.stringify({ location: userLocation }),
             });
             const result = await response.json();
             if (!response.ok) {
                 throw new Error(result.error || 'Sync request failed');
             }
             toast({ title: "Sync Successful", description: `Refreshed data for location: ${userLocation}.` });

            // --- Direct Client Flow Call (Alternative - Less Secure) ---
            /*
            // Ensure syncMaterialsFlow is client-callable and secure
            // The flow currently expects lat/lng, would need modification for location string
            const result = await runFlow(syncMaterialsFlow, { location: userLocation }); // Pass location string
            toast({ title: "Sync Successful", description: `Refreshed prices.` });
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
             <CardDescription className="flex items-center gap-1">
                <MapPin className="h-3 w-3 text-muted-foreground"/> Set your location for accurate pricing. Displaying for: <span className="font-medium">{displayLocation}</span>.
             </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Manual Location Input Component */}
             <ManualLocationInput
                onLocationChange={setUserLocation}
                initialLocation={userLocation}
             />
            {/* Pass the userLocation state to MaterialSearch */}
            <MaterialSearch location={userLocation || 'US'} /> {/* Fallback to 'US' if empty */}

            <Button
                onClick={handleRefreshPrices}
                disabled={syncLoading || !userLocation} // Disable if syncing or no location set
                className="w-full sm:w-auto"
            >
                {syncLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {syncLoading ? "Refreshing..." : "Refresh Prices for Set Location"}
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
