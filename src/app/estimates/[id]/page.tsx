
// src/app/estimates/[id]/page.tsx
'use client'; // Needs to be client component for hooks

import { useState, useEffect } from 'react'; // Import hooks
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { VoiceNoteButton } from "@/components/voice-note";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Loader2, AlertTriangle } from "lucide-react"; // Import icons
import { getQuote } from '@/services/quote'; // Import the fetching function
import type { Quote } from '@/types/quote'; // Import the Quote type
import { Badge } from '@/components/ui/badge'; // Import Badge

export default function EstimatePage({ params }: { params: { id: string } }) {
  const [estimate, setEstimate] = useState<Quote | null>(null); // Use Quote type
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Fetch estimate details ---
  useEffect(() => {
    const fetchEstimateDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const fetchedEstimate = await getQuote(params.id); // Use your fetching function
        if (fetchedEstimate) {
          setEstimate(fetchedEstimate);
        } else {
          setError(`Estimate with ID ${params.id} not found or access denied.`);
        }
      } catch (err: any) {
        setError(`Error fetching estimate: ${err.message}`);
        console.error("Error fetching estimate details:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEstimateDetails();
  }, [params.id]); // Dependency on the estimate ID from params

  // Helper to get badge variant based on status
  const getStatusBadgeVariant = (status?: Quote['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'accepted': return "default"; // Primary
      case 'sent': return "secondary";
      case 'draft': return "outline";
      case 'rejected': return "destructive";
      default: return "outline";
    }
  };

  // --- Loading State ---
  if (loading) {
    return (
      <DashboardLayout>
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-10 w-1/4" />
             {/* Skeleton for voice note section */}
             <div className="mt-6 border-t pt-4">
                <Skeleton className="h-6 w-1/4 mb-4" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-10 w-1/3 mt-2" />
            </div>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  // --- Error State ---
  if (error) {
    return (
      <DashboardLayout>
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center"><AlertTriangle className="mr-2"/> Error Loading Estimate</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error}</p>
            {/* Optionally add a retry button */}
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  // --- Not Found State ---
  if (!estimate) {
     return (
      <DashboardLayout>
         <Card>
             <CardHeader>
                 <CardTitle>Estimate Not Found</CardTitle>
             </CardHeader>
             <CardContent>
                 <p>The requested estimate could not be found or you do not have permission to view it.</p>
             </CardContent>
         </Card>
      </DashboardLayout>
    );
  }

  // --- Estimate Found - Render Details ---
  return (
    <DashboardLayout>
      <section className="space-y-6">
        {/* Display Estimate Details */}
        <Card>
            <CardHeader>
                 <CardTitle className="flex items-center justify-between text-primary">
                    <div className="flex items-center">
                        <FileText className="mr-2 h-5 w-5"/>Estimate Details
                    </div>
                    <Badge variant={getStatusBadgeVariant(estimate.status)} className="capitalize text-xs">
                        {estimate.status}
                    </Badge>
                 </CardTitle>
                 <CardDescription>ID: {params.id}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                <p><span className="font-semibold text-muted-foreground">Client:</span> {estimate.clientName}</p>
                <p><span className="font-semibold text-muted-foreground">Description:</span> {estimate.description}</p>
                <p><span className="font-semibold text-muted-foreground">Total:</span> <span className="font-bold text-lg">${estimate.total.toFixed(2)}</span></p>
                <p><span className="font-semibold text-muted-foreground">Created:</span> {estimate.createdAt.toLocaleDateString()}</p>

                {/* TODO: Display Line Items */}
                {/* {estimate.items && estimate.items.length > 0 && (
                    <div className="pt-3 mt-3 border-t">
                        <h4 className="font-semibold mb-2">Line Items:</h4>
                         Render items here...
                    </div>
                )} */}

                 {/* TODO: Display Client Approval Info if available */}
                 {/* {estimate.clientApproval && (
                    <div className="pt-3 mt-3 border-t">
                         <h4 className="font-semibold mb-2">Client Approval:</h4>
                         <p>Status: <Badge variant={getStatusBadgeVariant(estimate.clientApproval.status)}>{estimate.clientApproval.status}</Badge></p>
                         {estimate.clientApproval.approvedAt && <p>Date: {new Date(estimate.clientApproval.approvedAt).toLocaleString()}</p>}
                         {estimate.clientApproval.clientName && <p>Approved By: {estimate.clientApproval.clientName}</p>}
                         {estimate.clientApproval.clientComment && <p>Comment: {estimate.clientApproval.clientComment}</p>}
                         {estimate.clientApproval.clientSignatureUrl && <img src={estimate.clientApproval.clientSignatureUrl} alt="Client Signature" className="max-w-xs border mt-2"/>}
                    </div>
                 )} */}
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
            </CardContent>
        </Card>
      </section>
    </DashboardLayout>
  );
}

