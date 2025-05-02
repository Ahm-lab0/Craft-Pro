"use client";
import useSWR from 'swr';
import { Skeleton } from './ui/skeleton'; // Import Skeleton for loading state
import { Alert, AlertDescription, AlertTitle } from './ui/alert'; // Import Alert for error state
import { AlertCircle } from 'lucide-react'; // Import icon for error alert

// Define a basic type for the material data from the API
interface Material {
  id: string | number; // Assuming an ID field exists
  name: string;
  // Add other fields if they exist in the API response (e.g., description, category)
}

// Define the structure of the API response (adjust based on actual API)
interface ApiResponse {
  data: Material[]; // Assuming the materials are in a 'data' array
  // Add other potential fields like pagination info if the API provides them
}

// Fetcher function for SWR
const fetcher = async (url: string): Promise<ApiResponse> => {
  const res = await fetch(url);
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({})); // Try to parse error details
    const error = new Error(errorData?.error || `An error occurred while fetching the data (status: ${res.status})`);
    // Attach extra info to the error object
    (error as any).info = errorData;
    (error as any).status = res.status;
    throw error;
  }
  return res.json();
};

export function MaterialSearch() {
  // Use SWR to fetch data - searches for 'steel' by default
  const { data: apiResponse, error, isLoading } = useSWR<ApiResponse>('/api/materials?search=steel&location=US', fetcher);

  // Handle loading state
  if (isLoading) {
      return (
        <div className="space-y-2 p-4 border rounded-md">
            <h3 className="text-lg font-semibold mb-2">Loading Materials...</h3>
            <Skeleton className="h-6 w-full rounded-md" />
            <Skeleton className="h-6 w-3/4 rounded-md" />
            <Skeleton className="h-6 w-full rounded-md" />
        </div>
      );
  }

  // Handle error state
  if (error) {
     console.error("SWR Fetch Error:", error);
     return (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4"/>
            <AlertTitle>Error Loading Materials</AlertTitle>
            <AlertDescription>
                Failed to load material data. Please try again later.
                {error.message && <span className="block mt-1 text-xs">Details: {error.message}</span>}
            </AlertDescription>
        </Alert>
     );
  }

  // Handle case where data is fetched but the 'data' array is missing or empty
  const materials = apiResponse?.data;
  if (!materials || materials.length === 0) {
      return (
        <div className="p-4 border rounded-md text-center">
            <p className="text-muted-foreground">No materials found for "steel".</p>
        </div>
      );
  }

  // Render the list of materials
  return (
    <div className="space-y-2 p-4 border rounded-md">
       <h3 className="text-lg font-semibold mb-2">Materials Search Results (Steel)</h3>
      {materials.map((material: Material) => ( // Ensure type is Material
        <div key={material.id} className="p-2 border-b last:border-b-0 text-sm">
            {material.name}
            {/* You can display other material properties here */}
        </div>
      ))}
    </div>
  );
}
