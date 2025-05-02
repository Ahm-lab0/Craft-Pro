
// src/app/estimates/[id]/page.tsx
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { VoiceNoteButton } from "@/components/voice-note";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText } from "lucide-react";
// Import necessary hooks and functions to fetch estimate details
// import { useState, useEffect } from 'react';
// import { getQuote } from '@/services/quote'; // Assuming getQuote fetches details
// import type { Quote } from '@/types/quote';

// Placeholder for estimate data - replace with actual fetching logic
interface EstimateDetails {
  clientName: string;
  description: string;
  total: number;
  createdAt: Date;
  // Add other relevant fields
}

export default function EstimatePage({ params }: { params: { id: string } }) {
  // --- Add state and effect for fetching estimate details ---
  // const [estimate, setEstimate] = useState<EstimateDetails | null>(null);
  // const [loading, setLoading] = useState(true);
  // const [error, setError] = useState<string | null>(null);

  // useEffect(() => {
  //   const fetchEstimateDetails = async () => {
  //     setLoading(true);
  //     setError(null);
  //     try {
  //       const fetchedEstimate = await getQuote(params.id); // Use your fetching function
  //       if (fetchedEstimate) {
  //         setEstimate(fetchedEstimate);
  //       } else {
  //         setError(`Estimate with ID ${params.id} not found or access denied.`);
  //       }
  //     } catch (err: any) {
  //       setError(`Error fetching estimate: ${err.message}`);
  //     } finally {
  //       setLoading(false);
  //     }
  //   };
  //   fetchEstimateDetails();
  // }, [params.id]);

  // if (loading) {
  //   return (
  //     <DashboardLayout>
  //       <Card>
  //         <CardHeader>
  //           <Skeleton className="h-8 w-3/4" />
  //           <Skeleton className="h-4 w-1/2 mt-2" />
  //         </CardHeader>
  //         <CardContent className="space-y-4">
  //           <Skeleton className="h-4 w-full" />
  //           <Skeleton className="h-4 w-2/3" />
  //           <Skeleton className="h-10 w-1/4" />
  //         </CardContent>
  //       </Card>
  //     </DashboardLayout>
  //   );
  // }

  // if (error) {
  //   return (
  //     <DashboardLayout>
  //       <Card className="border-destructive">
  //         <CardHeader>
  //           <CardTitle className="text-destructive">Error Loading Estimate</CardTitle>
  //         </CardHeader>
  //         <CardContent>
  //           <p>{error}</p>
  //         </CardContent>
  //       </Card>
  //     </DashboardLayout>
  //   );
  // }

  // if (!estimate) {
  //    return (
  //     <DashboardLayout>
  //       <p>Estimate not found.</p> {/* Fallback if not loading and no error but still no estimate */}
  //     </DashboardLayout>
  //   );
  // }

  // --- Placeholder content until data fetching is implemented ---
  const placeholderEstimate: EstimateDetails = {
    clientName: "Placeholder Client",
    description: "Placeholder description for estimate " + params.id,
    total: 1234.56,
    createdAt: new Date(),
  };
  const estimate = placeholderEstimate;
  // --- End Placeholder ---

  return (
    <DashboardLayout>
      <section className="space-y-6">
        {/* Display Estimate Details */}
        <Card>
            <CardHeader>
                 <CardTitle className="flex items-center text-primary"><FileText className="mr-2 h-5 w-5"/>Estimate Details</CardTitle>
                 <CardDescription>ID: {params.id}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
                <p><span className="font-semibold">Client:</span> {estimate.clientName}</p>
                <p><span className="font-semibold">Description:</span> {estimate.description}</p>
                <p><span className="font-semibold">Total:</span> ${estimate.total.toFixed(2)}</p>
                <p><span className="font-semibold">Created:</span> {estimate.createdAt.toLocaleDateString()}</p>
                {/* Add more estimate details here */}
            </CardContent>
        </Card>

        {/* Voice Notes Section */}
        <Card>
            <CardHeader>
                <CardTitle>Field Notes</CardTitle>
                <CardDescription>Record voice notes related to this estimate.</CardDescription>
            </CardHeader>
            <CardContent>
                <VoiceNoteButton estimateId={params.id} />
                {/* TODO: Add section to display saved voice notes */}
                {/* <div className="mt-4">
                    <h4 className="font-medium mb-2">Saved Notes:</h4>
                     Display list of notes here
                </div> */}
            </CardContent>
        </Card>
      </section>
    </DashboardLayout>
  );
}
