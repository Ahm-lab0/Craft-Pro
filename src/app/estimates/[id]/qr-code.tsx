// app/estimates/[id]/qr-code.tsx
'use client'; // This component uses hooks, mark as client component

import React, { useEffect, useState } from 'react';
import QRCode from "qrcode.react";
import { useEstimate } from "@/lib/hooks/useEstimate"; // Assuming this hook exists or will be created
import { Skeleton } from '@/components/ui/skeleton'; // For loading state

export function EstimateQRCode({ estimateId }: { estimateId: string }) {
  const { estimate, loading, error } = useEstimate(estimateId);
  const [appUrl, setAppUrl] = useState<string | undefined>(undefined);

  // Get NEXT_PUBLIC_APP_URL on the client side
  useEffect(() => {
    setAppUrl(process.env.NEXT_PUBLIC_APP_URL);
  }, []);

  if (loading) {
    return (
        <div className="flex flex-col items-center gap-2">
            <Skeleton className="h-48 w-48 rounded-md" />
            <Skeleton className="h-4 w-3/4 rounded-md" />
        </div>
    );
  }

  if (error) {
     console.error("Error loading estimate for QR:", error);
     return <p className="text-destructive text-xs text-center">Error loading QR code data.</p>;
  }

  // Handle missing URL or token cases gracefully
  if (!appUrl) {
      console.error("NEXT_PUBLIC_APP_URL is not defined.");
      return <p className="text-destructive text-xs text-center">App URL configuration missing.</p>;
  }
  if (!estimate?.publicToken) {
      console.warn(`Estimate ${estimateId} does not have a public token.`);
      // Don't render anything or show a placeholder if no token exists
      return null;
  }

  const url = `${appUrl}/public/estimate/${estimate.publicToken}`;

  return (
    <div className="flex flex-col items-center gap-2 p-4 border rounded-lg shadow-sm bg-card">
       <p className="text-sm font-medium text-card-foreground">Scan for Client Approval</p>
      <QRCode value={url} size={180} level="H" /> {/* Use higher error correction */}
      <span className="text-xs text-muted-foreground break-all text-center mt-2">{url}</span>
    </div>
  );
}
