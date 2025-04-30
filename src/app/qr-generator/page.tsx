
"use client";

import { useState } from 'react';
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { callGenerateClientAcceptancePage } from '@/ai/client';
import { QrCode, FileSearch } from 'lucide-react';

export default function QrGeneratorPage() {
  const [quoteId, setQuoteId] = useState('');
  const [qrCodeDataUri, setQrCodeDataUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteId.trim()) {
        toast({ title: "Input Required", description: "Please enter a Quote ID.", variant: "destructive" });
        return;
    }
    setLoading(true);
    setQrCodeDataUri(null); // Clear previous QR code

    try {
      const result = await callGenerateClientAcceptancePage({ quoteId });
      if (result.acceptancePageUrl) {
        setQrCodeDataUri(result.acceptancePageUrl);
        toast({
          title: "QR Code Generated",
          description: `QR code ready for quote ID: ${quoteId}.`,
        });
      } else {
         throw new Error("No QR code URL returned from the flow.");
      }
    } catch (error: any) {
      console.error("Error generating QR code:", error);
      toast({
        title: "QR Generation Failed",
        description: error.message || `Could not generate QR code for quote ${quoteId}. Ensure the quote ID is valid.`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-3xl font-bold mb-6 text-primary">Generate Client Acceptance QR</h1>
      <Card className="w-full max-w-lg mx-auto shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center"><QrCode className="mr-2 h-5 w-5"/> Generate QR Code</CardTitle>
          <CardDescription>Enter the Quote ID to generate a unique QR code for client acceptance.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="quoteId">Quote ID</Label>
              <Input
                id="quoteId"
                type="text"
                placeholder="Enter Quote ID (e.g., qXYZ123)"
                value={quoteId}
                onChange={(e) => setQuoteId(e.target.value)}
                required
                disabled={loading}
                className="bg-background"
              />
            </div>
            <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={loading}>
              {loading ? 'Generating...' : <><FileSearch className="mr-2 h-4 w-4"/> Generate QR Code</>}
            </Button>
          </form>

          {loading && (
             <div className="mt-6 flex flex-col items-center space-y-2">
                <Skeleton className="h-32 w-32 rounded-md" />
                <Skeleton className="h-4 w-1/2 rounded-md" />
             </div>
          )}

          {qrCodeDataUri && !loading && (
            <div className="mt-6 flex flex-col items-center border-t pt-4">
               <p className="text-md font-semibold mb-2 text-center">Acceptance QR Code for Quote: {quoteId}</p>
               <img
                src={qrCodeDataUri}
                alt={`QR Code for Quote ${quoteId}`}
                className="w-48 h-48 border rounded-lg p-1 bg-white" // Added padding and background
              />
              <p className="text-sm text-muted-foreground mt-2 text-center">Client can scan this code to view and accept the quote.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
