// app/components/material-prices.tsx
"use client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'; // Import Card components
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'; // Import Table components
import { Button } from '@/components/ui/button'; // Import Button
import { useGeoLocation } from '@/hooks/useGeoLocation'; // Import the geolocation hook
import { db } from '@/lib/firebase/config'; // Import db instance
// import { useFirestoreDocData } from 'reactfire'; // reactfire might not be installed/configured
import { useState, useEffect } from 'react'; // Using useState/useEffect for now
import { doc, onSnapshot } from 'firebase/firestore'; // Import Firestore functions
import { useToast } from '@/hooks/use-toast'; // Import toast for feedback
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react'; // Import icons

// Define a type for the expected structure of a material item
interface MaterialItem {
  id: string;
  name: string;
  cost: number; // Assuming cost is in cents
  carbon?: number; // Optional carbon impact
  // Add other relevant fields
}

// Define a type for the expected structure of the materials document
interface MaterialsDocument {
  items?: MaterialItem[]; // Array of material items
  // Add other fields if the document has more data
}

export function MaterialPrices() {
  const { lat, lng, country, city, loading: geoLoading, error: geoError } = useGeoLocation();
  const [materialsData, setMaterialsData] = useState<MaterialsDocument | null>(null);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsError, setMaterialsError] = useState<string | null>(null);
  const [refreshLoading, setRefreshLoading] = useState(false);
  const { toast } = useToast();

  // --- ReactFire alternative using onSnapshot ---
  useEffect(() => {
    // Only fetch if country is determined and db is available
    if (!country || !db) {
       if (country === null && !geoLoading) { // Handle case where country couldn't be determined
           setMaterialsError("Could not determine country to fetch prices.");
       }
       setMaterialsLoading(false);
       return;
    }

    setMaterialsLoading(true);
    setMaterialsError(null);
    console.log(`Setting up Firestore listener for materialCache/${country}`);

    // TODO: Verify Firestore structure. The original implementation stored each material
    // as a separate doc in 'materialCache' filtered by location. This code assumes
    // a single document per country containing an 'items' array. Adjust if necessary.
    const materialRef = doc(db, 'materialCache', country); // Assumes country-level documents

    const unsubscribe = onSnapshot(materialRef, (docSnap) => {
      if (docSnap.exists()) {
        setMaterialsData(docSnap.data() as MaterialsDocument);
        console.log(`Received data for ${country}:`, docSnap.data());
        setMaterialsError(null); // Clear error on success
      } else {
        setMaterialsData(null); // No data found for this country
        console.log(`No material data found for country: ${country}`);
        setMaterialsError(`No cached material prices found for ${country}. Try refreshing.`);
      }
      setMaterialsLoading(false);
    }, (error) => {
      console.error(`Error fetching materials for ${country}:`, error);
      setMaterialsError(`Failed to load material prices: ${error.message}`);
      setMaterialsData(null);
      setMaterialsLoading(false);
    });

    // Cleanup listener on unmount or when country changes
    return () => unsubscribe();

  }, [country, geoLoading]); // Rerun when country is determined or geoLoading finishes
  // --- End ReactFire alternative ---


  // const materialRef = db.collection('materialCache').doc(country || 'default');
  // const { data: materials } = useFirestoreDocData(materialRef); // <-- This requires reactfire setup


  const refreshPrices = async () => {
    if (!lat || !lng || !country) {
        toast({ title: "Location Missing", description: "Cannot refresh prices without location coordinates and country.", variant: "destructive"});
        return;
    }
    setRefreshLoading(true);
    toast({ title: "Sync Requested", description: `Requesting price refresh for ${city || country}...` });
    try {
        // TODO: Update API endpoint/payload if needed.
        // The API route /api/sync-materials currently expects 'location' (string).
        // Sending lat/lng here requires the API route or the Genkit flow to handle coordinates.
        // Option 1: Pass coordinates (modify API/Flow)
        // const response = await fetch('/api/sync-materials', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({ latitude: lat, longitude: lng }),
        // });
        // Option 2: Pass derived location string (use country or city/country)
         const response = await fetch('/api/sync-materials', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ location: country }), // Use country as location for now
         });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Sync request failed');
      }
      toast({ title: "Sync Successful", description: `Price refresh initiated for ${country}. Data will update shortly.` });
      // Note: Data will update via the onSnapshot listener, no need to manually setMaterialsData here
    } catch (error: any) {
      console.error("Error refreshing prices:", error);
      toast({ title: "Sync Failed", description: error.message || "Could not refresh prices.", variant: "destructive"});
    } finally {
        setRefreshLoading(false);
    }
  };

  if (geoLoading) {
       return (
            <Card className="p-6">
                <CardHeader>
                    <CardTitle className="text-lg font-medium flex items-center">
                       <Loader2 className="mr-2 h-5 w-5 animate-spin"/> Detecting Your Location...
                    </CardTitle>
                    <CardDescription>Fetching location to show relevant material prices.</CardDescription>
                </CardHeader>
            </Card>
       );
  }

  if (geoError) {
      return (
            <Card className="p-6 border-destructive">
                <CardHeader>
                    <CardTitle className="text-lg font-medium flex items-center text-destructive">
                        <AlertCircle className="mr-2 h-5 w-5"/> Location Error
                    </CardTitle>
                    <CardDescription className="text-destructive">{geoError}</CardDescription>
                </CardHeader>
            </Card>
       );
  }


  return (
    <Card className="p-6 shadow-md">
      <CardHeader className="p-0 mb-4">
         <div className="flex justify-between items-center">
             <CardTitle className="text-lg font-medium">
             {/* Display detected location */}
             Material Prices for {city ? `${city}, ` : ''}{country || 'your area'}
             </CardTitle>
            <Button onClick={refreshPrices} size="sm" variant="outline" disabled={refreshLoading || !country}>
                 {refreshLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4"/>}
                {refreshLoading ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
           <CardDescription>Displaying cached prices. Click refresh to update.</CardDescription>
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
                    No cached material data available for {country}. Try refreshing prices.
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
                        {materialsData.items.map((item) => (
                            <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell className="text-right">
                                {/* Ensure cost exists and is a number before formatting */}
                                {typeof item.cost === 'number' ? `$${(item.cost / 100).toFixed(2)}` : 'N/A'}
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
