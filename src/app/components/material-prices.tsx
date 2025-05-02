
// app/components/material-prices.tsx
"use client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'; // Import Card components
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'; // Import Table components
import { Button } from '@/components/ui/button'; // Import Button
import { useGeoLocation } from '@/hooks/useGeoLocation'; // Import useGeoLocation hook
import { db } from '@/lib/firebase/config'; // Import db instance
import { useState, useEffect } from 'react'; // Using useState/useEffect
import { doc, onSnapshot, Timestamp } from 'firebase/firestore'; // Import Firestore functions
import { useToast } from '@/hooks/use-toast'; // Import toast for feedback
import { Loader2, AlertCircle, RefreshCw, MapPin } from 'lucide-react'; // Import icons
import { ManualLocationInput } from './manual-location-input'; // Import manual location input

// Define a type for the expected structure of a material item
interface MaterialItem {
  id: string;
  name: string;
  materialRateUsdCents?: number; // Make optional as it might not exist
  carbon?: number; // Optional carbon impact
  lastUpdated?: Timestamp | Date; // Allow Date or Timestamp
  // Add other relevant fields
}

// Define a type for the expected structure of the materials document
interface MaterialsDocument {
  items?: MaterialItem[]; // Array of material items
  updatedAt?: Timestamp | Date; // Top-level update timestamp
  // Add other fields if the document has more data
}

export function MaterialPrices() {
  const { lat, lng, country, city, loading: geoLoading, error: geoError } = useGeoLocation();
  // Determine location string: prefer specific country code, fallback to 'US' or other default
  const derivedLocation = country || 'US'; // Use derived country or default
  const [userLocation, setUserLocation] = useState(derivedLocation); // State for user-set/derived location
  const [materialsData, setMaterialsData] = useState<MaterialsDocument | null>(null);
  const [materialsLoading, setMaterialsLoading] = useState(true); // Start loading initially
  const [materialsError, setMaterialsError] = useState<string | null>(null);
  const [refreshLoading, setRefreshLoading] = useState(false);
  const { toast } = useToast();

  // Update userLocation state when derivedLocation changes (after geo-lookup)
  useEffect(() => {
    setUserLocation(derivedLocation);
  }, [derivedLocation]);

  // Fetch materials based on userLocation
  useEffect(() => {
    // Basic validation
    if (!userLocation || !db) {
       setMaterialsError("Please set a location to view prices.");
       setMaterialsLoading(false);
       setMaterialsData(null);
       return;
    }

    setMaterialsLoading(true);
    setMaterialsError(null);
    console.log(`Setting up Firestore listener for materialCache/${userLocation}`); // Use userLocation

    // Query based on userLocation. Assumes doc ID is location string (e.g., 'US', 'London, UK')
    const materialRef = doc(db, 'materialCache', userLocation);

    const unsubscribe = onSnapshot(materialRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as MaterialsDocument; // Cast data
        // Optional: Convert nested timestamps if needed
        if (data.items) {
          data.items = data.items.map(item => ({
            ...item,
            lastUpdated: item.lastUpdated?.toDate ? item.lastUpdated.toDate() : item.lastUpdated,
          }));
        }
        setMaterialsData(data);
        console.log(`Received data for ${userLocation}:`, data);
        setMaterialsError(null); // Clear error on success
      } else {
        setMaterialsData(null); // No data found for this location
        console.log(`No material data found for location: ${userLocation}`);
        setMaterialsError(`No cached material prices found for ${userLocation}. Try refreshing.`);
      }
      setMaterialsLoading(false);
    }, (error) => {
      console.error(`Error fetching materials for ${userLocation}:`, error);
      setMaterialsError(`Failed to load material prices: ${error.message}`);
      setMaterialsData(null);
      setMaterialsLoading(false);
    });

    // Cleanup listener on unmount or when userLocation changes
    return () => unsubscribe();

  }, [userLocation]); // Rerun when userLocation changes


  const refreshPrices = async () => {
    // Use derived lat/lng if available and user hasn't manually set a different location
    // Or just use the userLocation string if the API/flow supports it
    const locationDataToSend = lat && lng && userLocation === derivedLocation
        ? { lat, lng } // Send coordinates if they match current location
        : { location: userLocation }; // Otherwise send the location string

    if (!locationDataToSend.lat && !locationDataToSend.lng && !locationDataToSend.location) {
        toast({ title: "Location Missing", description: "Cannot refresh prices without coordinates or a set location.", variant: "destructive"});
        return;
    }

    setRefreshLoading(true);
    toast({ title: "Sync Requested", description: `Requesting price refresh for ${userLocation}...` });
    try {
        // Call API with the determined location data
         const response = await fetch('/api/sync-materials', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify(locationDataToSend),
         });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Sync request failed');
      }
      toast({ title: "Sync Successful", description: `Price refresh initiated for ${userLocation}. Data will update shortly.` });
      // Data will update via the onSnapshot listener
    } catch (error: any) {
      console.error("Error refreshing prices:", error);
      toast({ title: "Sync Failed", description: error.message || "Could not refresh prices.", variant: "destructive"});
    } finally {
        setRefreshLoading(false);
    }
  };

  // Display Geolocation loading/error states
   const displayLocationText = geoLoading ? 'Detecting...' : (geoError ? 'Unavailable' : (city ? `${city}, ${country}` : country || userLocation || 'Not Set'));


  return (
    <Card className="p-6 shadow-md">
      <CardHeader className="p-0 mb-4">
         <div className="flex justify-between items-center flex-wrap gap-y-2">
             <CardTitle className="text-lg font-medium flex items-center gap-1">
                 <MapPin className="h-4 w-4 text-muted-foreground" /> Material Prices for <span className="text-primary">{userLocation || 'Not Set'}</span>
             </CardTitle>
             <div className="flex items-center gap-2">
                {/* Add ManualLocationInput here */}
                 <ManualLocationInput
                     onLocationChange={setUserLocation} // Update userLocation state directly
                     initialLocation={userLocation}
                 />
                <Button onClick={refreshPrices} size="sm" variant="outline" disabled={refreshLoading || !userLocation}>
                     {refreshLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4"/>}
                    {refreshLoading ? 'Refreshing...' : 'Refresh'}
                </Button>
             </div>
          </div>
           <CardDescription>
                Location: {displayLocationText} {geoError && `(${geoError})`}
                <br/>Enter location for pricing. Click refresh to update.
            </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
           {materialsLoading ? (
              <div className="flex justify-center items-center h-40">
                   <Loader2 className="h-8 w-8 animate-spin text-primary" />
                   <span className="ml-3 text-muted-foreground">Loading prices...</span>
              </div>
           ) : materialsError ? (
                <Alert variant="destructive">
                   <AlertCircle className="h-4 w-4"/>
                   <AlertTitle>Error Loading Prices</AlertTitle>
                   <AlertDescription>{materialsError}</AlertDescription>
                </Alert>
           ) : !materialsData?.items || materialsData.items.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">
                    {userLocation ? `No cached material data available for ${userLocation}. Try refreshing prices.` : 'Please set a location to view prices.'}
                </p>
           ) : (
                <div className="max-h-96 overflow-y-auto border rounded-md">
                    <Table>
                        <TableHeader className="sticky top-0 bg-muted">
                        <TableRow>
                            <TableHead>Material</TableHead>
                            <TableHead className="text-right">Unit Cost</TableHead>
                             {/* TODO: Add Carbon Impact column if data is available */}
                             {/* <TableHead className="text-right">Carbon Impact</TableHead> */}
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {materialsData.items.map((item, index) => ( // Use index for key if item.id is not guaranteed
                            <TableRow key={item.id || index}>
                            <TableCell className="font-medium">{item.name || 'N/A'}</TableCell>
                            <TableCell className="text-right">
                                {/* Ensure cost exists and is a number before formatting */}
                                {typeof item.materialRateUsdCents === 'number' ? `$${(item.materialRateUsdCents / 100).toFixed(2)}` : 'N/A'}
                            </TableCell>
                            {/* TODO: Add Carbon Impact cell if data is available */}
                            {/* <TableCell className="text-right text-xs text-muted-foreground">
                                {typeof item.carbon === 'number' ? `${item.carbon} kgCO₂e` : '-'}
                             </TableCell> */}
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </div>
           )}
      </CardContent>
    </Card>
  );
}
