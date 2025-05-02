"use client";
import { useState } from 'react';
import { Input } from '@/components/ui/input';
// Note: reactfire requires specific setup (FirestoreProvider).
// Assuming reactfire and firebase are configured correctly.
// Replace with appropriate library/hook if reactfire is not used.
// import { useFirestoreCollectionData } from 'reactfire';
import { collection, query, where, getDocs, DocumentData, QueryDocumentSnapshot } from 'firebase/firestore'; // Import Firestore functions
import { db } from '@/lib/firebase/config'; // Import db instance
import { useEffect } from 'react';
import { Skeleton } from './ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { AlertCircle } from 'lucide-react';

// Define a type for the material data from Firestore
interface MaterialData {
  id: string;
  name: string;
  materialRateUsdCents?: number;
  lastUpdated?: {
    toDate: () => Date; // Firestore Timestamp has a toDate method
  };
  // Add other fields if necessary
}

export function MaterialSearch({ location }: { location: string }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [materials, setMaterials] = useState<MaterialData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMaterials = async () => {
      if (!db || !location) {
          setError("Database or location is not available.");
          setMaterials([]); // Clear materials
          setLoading(false);
          return;
      }
      if (!searchTerm.trim()) {
          setMaterials([]); // Clear results if search term is empty
          setLoading(false);
          setError(null);
          return;
      }

      setLoading(true);
      setError(null);

      try {
        console.log(`Querying Firestore for materials: location='${location}', name starting with '${searchTerm}'`);
        // Firestore query: case-sensitive prefix match
        const materialsQuery = query(
          collection(db, 'materialCache'),
          where('location', '==', location),
          where('name', '>=', searchTerm), // Start with search term
          where('name', '<=', searchTerm + '\uf8ff') // End with search term + high code point
        );

        const querySnapshot = await getDocs(materialsQuery);
        const fetchedMaterials: MaterialData[] = querySnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => ({
          id: doc.id,
          ...(doc.data() as Omit<MaterialData, 'id'>), // Cast data, exclude id we already have
        }));

        console.log(`Found ${fetchedMaterials.length} materials.`);
        setMaterials(fetchedMaterials);

      } catch (err: any) {
        console.error("Error fetching materials from Firestore:", err);
        setError(err.message || "Failed to fetch materials.");
        setMaterials([]);
      } finally {
        setLoading(false);
      }
    };

    // Debounce the fetch
    const handler = setTimeout(() => {
      fetchMaterials();
    }, 300); // Adjust debounce time as needed

    return () => clearTimeout(handler);

  }, [searchTerm, location]);

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search cached materials..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="bg-background" // Ensure input has appropriate styling
      />

       {error && (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4"/>
                <AlertTitle>Error</AlertTitle>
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
          <div className="grid gap-2 max-h-60 overflow-y-auto">
            {materials.map(material => (
              <div key={material.id} className="p-4 border rounded-md bg-card shadow-sm">
                <h3 className="font-medium text-card-foreground">{material.name}</h3>
                 {material.materialRateUsdCents !== undefined && (
                    <p className="text-sm text-muted-foreground">
                        Material Cost: ${(material.materialRateUsdCents / 100).toFixed(2)}/unit
                    </p>
                 )}
                 {material.lastUpdated?.toDate && (
                    <p className="text-xs text-muted-foreground mt-1">
                        Last Updated: {material.lastUpdated.toDate().toLocaleDateString()}
                    </p>
                 )}
              </div>
            ))}
          </div>
      ) : (
         searchTerm && !error && <p className="text-muted-foreground text-sm text-center pt-4">No cached materials found for "{searchTerm}" in {location}.</p>
      )}
    </div>
  );
}
