// app/estimates/new/page.tsx
"use client"; // Required for client-side hooks
import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'; // Import layout
import { Input } from '@/components/ui/input'; // Import Input
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'; // Import Card
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'; // Import Alert
import { AlertCircle } from 'lucide-react'; // Import icon

// Define a basic type for the material data
interface Material {
  id: string | number; // Assuming an ID field exists
  name: string;
  // Add other fields if they exist in the API response
}

export default function NewEstimate() {
  const [materials, setMaterials] = useState<Material[]>([]); // Use Material type
  const [searchTerm, setSearchTerm] = useState('concrete');
  const [loading, setLoading] = useState(true); // Add loading state
  const [error, setError] = useState<string | null>(null); // Add error state

  // Fetch when component mounts or searchTerm changes
  useEffect(() => {
    const fetchMaterials = async () => {
      setLoading(true);
      setError(null);
      try {
         console.log(`Fetching materials for search term: ${searchTerm}`);
        const response = await fetch(`/api/materials?search=${encodeURIComponent(searchTerm)}`); // Encode search term
        if (!response.ok) {
           const errorData = await response.json().catch(() => ({ error: `API request failed with status ${response.status}` }));
          throw new Error(errorData?.error || `API request failed with status ${response.status}`);
        }
        const data = await response.json();
        // Assuming the API returns data in the format { data: [...] }
        setMaterials(Array.isArray(data?.data) ? data.data : []);
        console.log(`Fetched ${data?.data?.length ?? 0} materials.`);
      } catch (err: any) {
        console.error("Error fetching materials:", err);
        setError(err.message || "Failed to fetch materials.");
        setMaterials([]); // Clear materials on error
      } finally {
        setLoading(false);
      }
    };

    // Debounce the fetch call to avoid excessive API requests while typing
    const handler = setTimeout(() => {
        if (searchTerm.trim()) { // Only fetch if search term is not empty
            fetchMaterials();
        } else {
            setMaterials([]); // Clear results if search term is empty
            setLoading(false);
        }
    }, 500); // Wait 500ms after the user stops typing

    // Cleanup function to clear the timeout if the component unmounts or searchTerm changes again quickly
    return () => clearTimeout(handler);

  }, [searchTerm]); // Re-run effect when searchTerm changes

  return (
     <DashboardLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6 text-primary">Material Search</h1>
        <Card className="w-full max-w-2xl mx-auto">
          <CardHeader>
             <CardTitle>Search 2050 Materials</CardTitle>
             <CardDescription>Find materials using the 2050 Materials API.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Search for materials (e.g., concrete, insulation)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-background"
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
                  <Skeleton key={i} className="h-8 w-full rounded-md" />
                ))}
              </div>
            ) : materials.length > 0 ? (
              <div className="space-y-2 pt-2 max-h-60 overflow-y-auto">
                {materials.map((material) => (
                  <div key={material.id} className="p-2 border rounded-md hover:bg-secondary transition-colors text-sm">
                     {material.name}
                     {/* Display other material details if needed */}
                  </div>
                ))}
              </div>
            ) : (
              !error && <p className="text-muted-foreground text-sm text-center pt-4">No materials found for "{searchTerm}".</p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
