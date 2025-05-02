// src/components/material-search.tsx
"use client";
import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
// Assuming reactfire setup or replace with direct Firestore SDK usage
// If not using reactfire, import necessary Firestore functions:
import { collection, query, where, getDocs, DocumentData, QueryDocumentSnapshot, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/config'; // Import db instance
import { Skeleton } from './ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { AlertCircle, Search } from 'lucide-react'; // Added Search icon
import { Timestamp } from 'firebase/firestore'; // Import Timestamp

// Define a type for the material data from Firestore
interface MaterialData {
  id: string;
  name: string;
  materialRateUsdCents?: number;
  lastUpdated?: Timestamp | Date; // Allow Date or Timestamp
  // Add other fields if necessary
}

export function MaterialSearch({ location }: { location: string }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [materials, setMaterials] = useState<MaterialData[]>([]);
  const [loading, setLoading] = useState(false); // Use separate loading state
  const [error, setError] = useState<string | null>(null);

  // --- Using direct Firestore SDK with onSnapshot for real-time updates (alternative to reactfire) ---
  useEffect(() => {
    // Basic validation
    if (!db || !location) {
        setError("Database or location is not available.");
        setMaterials([]);
        setLoading(false);
        return;
    }

    // Clear results if search term is empty, don't query
    if (!searchTerm.trim()) {
        setMaterials([]);
        setLoading(false);
        setError(null);
        return;
    }

    setLoading(true);
    setError(null);

    console.log(`Querying Firestore for materials: location='${location}', name starting with '${searchTerm}'`);

    // Construct the query
    const materialsQuery = query(
        collection(db, 'materialCache'),
        where('location', '==', location),
        // Use range query for prefix search (Firestore limitation)
        where('name', '>=', searchTerm),
        where('name', '<=', searchTerm + '\uf8ff') // '\uf8ff' is a high code point character
        // Optional: Add orderBy and limit if needed
        // orderBy('name'),
        // limit(20)
    );

    // Subscribe to query updates
    const unsubscribe = onSnapshot(materialsQuery, (querySnapshot) => {
        const fetchedMaterials: MaterialData[] = querySnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => {
             const data = doc.data();
             // Helper to convert Timestamp to Date
             const convertTimestamp = (ts: any): Date | undefined => ts?.toDate ? ts.toDate() : undefined;
             return {
                 id: doc.id,
                 name: data.name || 'Unnamed Material', // Provide default
                 materialRateUsdCents: data.materialRateUsdCents,
                 lastUpdated: convertTimestamp(data.lastUpdated), // Convert timestamp
                 // ...(data as Omit<MaterialData, 'id' | 'lastUpdated'>), // Cast rest of data
             };
        });
        setMaterials(fetchedMaterials);
        setError(null); // Clear error on successful update
        setLoading(false);
        console.log(`Firestore listener updated: Found ${fetchedMaterials.length} materials for "${searchTerm}" in ${location}.`);
    }, (err: any) => { // Handle listener errors
        console.error("Error fetching materials from Firestore:", err);
        setError(err.message || "Failed to fetch materials.");
        setMaterials([]);
        setLoading(false);
    });

    // Cleanup function to unsubscribe when component unmounts or dependencies change
    return () => unsubscribe();

  }, [searchTerm, location]); // Rerun effect when searchTerm or location changes

  // --- End direct Firestore SDK usage ---


  return (
    <div className="space-y-4">
       <div className="relative">
           <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
           <Input
             type="search"
             placeholder="Search cached materials (e.g., lumber, concrete)"
             value={searchTerm}
             onChange={(e) => setSearchTerm(e.target.value)}
             className="bg-input pl-8 w-full" // Add padding for icon
           />
       </div>

       {error && (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4"/>
                <AlertTitle>Error Loading Materials</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        )}

      {loading ? (
          <div className="space-y-2 pt-2">
             {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-md" />
             ))}
          </div>
      ) : materials.length > 0 ? (
          <div className="grid gap-2 max-h-60 overflow-y-auto border rounded-md p-2 bg-background">
            {materials.map(material => (
              <div key={material.id} className="p-3 border rounded-md bg-card shadow-sm hover:bg-secondary transition-colors">
                <h3 className="font-medium text-sm text-card-foreground">{material.name}</h3>
                 {material.materialRateUsdCents !== undefined && material.materialRateUsdCents !== null ? (
                    <p className="text-sm text-muted-foreground">
                        Material Cost: ${(material.materialRateUsdCents / 100).toFixed(2)}/unit
                    </p>
                 ) : (
                    <p className="text-sm text-muted-foreground italic">Cost not available</p>
                 )}
                 {material.lastUpdated instanceof Date && ( // Check if it's a Date object
                    <p className="text-xs text-muted-foreground mt-1">
                        Updated: {material.lastUpdated.toLocaleDateString()}
                    </p>
                 )}
              </div>
            ))}
          </div>
      ) : (
         searchTerm && !error && !loading && (
             <p className="text-muted-foreground text-sm text-center pt-4">
                No cached materials found matching "{searchTerm}" in {location}.
             </p>
         )
      )}
    </div>
  );
}
