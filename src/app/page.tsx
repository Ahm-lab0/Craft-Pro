'use client';

import React, { useState, useEffect } from 'react';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation'; // Import useRouter for redirection
// Import the renamed server action for image processing
import { processEstimateImage } from '@/ai/flows/process-estimate-image';
// Import shared types
import type { ProcessEstimateOutput, EstimateItem } from '@/types/estimate-types';
// Import voice recorder component
import VoiceRecorder from '@/components/VoiceRecorder';
// Import UI components
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Loader2, Upload, List, AudioLines } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { useToast } from "@/hooks/use-toast";
// Import useAuthContext to get the current user and verification status
import { useAuthContext } from '@/contexts/auth-context';
import { runFlow } from '@genkit-ai/next/client'; // Use client-side runFlow for text extraction


// Submit button for image upload form
function ImageSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing Image...
        </>
      ) : (
        <>
          <Upload className="mr-2 h-4 w-4" /> Process Image Estimate
        </>
      )}
    </Button>
  );
}

export default function HomePage() {
  const { toast } = useToast();
  // Use useAuthContext to check user status for redirection
  const { user, loading: loadingAuth, emailVerified } = useAuthContext();
  const router = useRouter(); // Initialize router for redirection

  // Use the imported ProcessEstimateOutput type
  const imageInitialState: ProcessEstimateOutput = { items: [], error: null };
  // Use the imported server action processEstimateImage
  const [imageState, imageFormAction] = useActionState(processEstimateImage, imageInitialState);
  const [voiceItems, setVoiceItems] = useState<EstimateItem[]>([]); // State specifically for voice items
  const [processingVoice, setProcessingVoice] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [activeInputMethod, setActiveInputMethod] = useState<'image' | 'voice'>('image');

  // --- REMOVED Redirect Logic ---
  // useEffect(() => {
  //   // Only redirect if auth is not loading, user exists, and email is verified
  //   if (!loadingAuth && user && emailVerified) {
  //     console.log("User authenticated and verified, redirecting from '/' to '/estimates'.");
  //     router.push('/estimates');
  //   }
  //   // No else needed, if not authenticated/verified, DashboardLayout will handle redirection eventually,
  //   // or the estimate creation UI will be shown.
  // }, [user, loadingAuth, emailVerified, router]);
  // --- End REMOVED Redirect Logic ---


  // Function to handle the result from the voice-to-text API
  const handleVoiceProcessingResult = async (audioBlob: Blob | null) => {
    if (!audioBlob) {
      toast({ title: "Recording Error", description: "No audio data received.", variant: "destructive" });
      return;
    }
    if (!user) {
      toast({ title: "Authentication Error", description: "You must be logged in to process voice input.", variant: "destructive" });
      return;
    }
    console.log("Voice processing initiated with audio blob:", audioBlob);
    setProcessingVoice(true);
    setProcessingError(null);
    setVoiceItems([]); // Clear previous voice items

    const formData = new FormData();
    formData.append('audio', audioBlob, `recording.${audioBlob.type.split('/')[1] || 'webm'}`);

    try {
        // Get the user's ID token
        const token = await user.getIdToken();

        // Call the API route with Authorization header
        const res = await fetch('/api/voice-to-text', {
            method: 'POST',
            headers: {
                // Pass the ID token for authentication
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        const data = await res.json();

        if (!res.ok) {
            console.error('API Error Response:', data.error || data);
            throw new Error(data.error?.message || `Voice processing failed with status ${res.status}`);
        }

        if (data.error) {
            throw new Error(data.error.message || "Unknown error from voice processing API.");
        }

        if (!Array.isArray(data.items)) {
            console.error("Invalid API response format. Expected 'items' array:", data);
            throw new Error("Received invalid data structure from voice processing service.");
        }

        // Use the imported EstimateItem type
        setVoiceItems(data.items as EstimateItem[]);
        toast({ title: "Voice Processing Successful", description: `Extracted ${data.items.length} items from voice input.` });

    } catch (error: any) {
        console.error("Error calling voice processing API:", error);
        setProcessingError(error.message || "Failed to process voice input.");
        toast({ title: "Voice Processing Failed", description: error.message || "An error occurred.", variant: "destructive" });
    } finally {
        setProcessingVoice(false);
    }
  };

  // Determine which state to use for displaying items/errors
  const displayState = activeInputMethod === 'image' ? imageState : { items: voiceItems, error: processingError };
  // Image loading is handled by useFormStatus within ImageSubmitButton
  // Voice loading is handled by the processingVoice state
  const isVoiceLoading = activeInputMethod === 'voice' && processingVoice;

  // While loading authentication, show a minimal loading state
  // The check for (user && emailVerified) was removed to prevent redirection even if logged in
  if (loadingAuth) {
    return (
       <DashboardLayout>
            <div className="flex items-center justify-center min-h-[calc(100vh-10rem)]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-3 text-muted-foreground">Loading dashboard...</p>
            </div>
       </DashboardLayout>
    );
  }


  // If not authenticated/verified yet (and not loading), show the estimate creation UI
  // The DashboardLayout wrapper will handle showing the appropriate UI (login prompt or children)
  return (
    <DashboardLayout>
      <h1 className="text-3xl font-bold mb-6 text-primary">Create Estimate</h1>

      {/* Input Method Toggle */}
      <div className="flex justify-center mb-4 gap-2">
         <Button
            variant={activeInputMethod === 'image' ? 'default' : 'outline'}
            onClick={() => setActiveInputMethod('image')}
            className={activeInputMethod === 'image' ? 'bg-primary text-primary-foreground' : ''}
          >
            <Upload className="mr-2 h-4 w-4" /> Upload Image
          </Button>
          <Button
             variant={activeInputMethod === 'voice' ? 'default' : 'outline'}
             onClick={() => setActiveInputMethod('voice')}
             className={activeInputMethod === 'voice' ? 'bg-primary text-primary-foreground' : ''}
             disabled={!user} // Disable voice input if user is not logged in
          >
            <AudioLines className="mr-2 h-4 w-4" /> Voice Input
          </Button>
      </div>

      {/* Image Upload Card */}
      {activeInputMethod === 'image' && (
        <Card className="w-full max-w-2xl mx-auto shadow-lg">
          <CardHeader>
            <CardTitle>Process Handwritten Estimate Image</CardTitle>
            <CardDescription>Upload an image of a handwritten estimate to extract line items using AI.</CardDescription>
          </CardHeader>
          {/* The form now calls imageFormAction which points to processEstimateImage */}
          <form action={imageFormAction}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="image-upload">Estimate Image</Label>
                <Input
                  id="image-upload"
                  type="file"
                  name="image" // Name matches the key expected by processEstimateImage
                  accept="image/*"
                  required
                  className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                />
              </div>
            </CardContent>
            <CardFooter>
              <ImageSubmitButton />
            </CardFooter>
          </form>
        </Card>
      )}

       {/* Voice Input Card */}
       {activeInputMethod === 'voice' && (
         <Card className="w-full max-w-2xl mx-auto shadow-lg">
          <CardHeader>
            <CardTitle>Process Voice Estimate</CardTitle>
            <CardDescription>Record your estimate items verbally. The system will process the audio and extract items.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             {user ? ( // Only render recorder if user is logged in
                <VoiceRecorder onRecordingComplete={handleVoiceProcessingResult} />
             ) : (
                 <Alert variant="default">
                    <AlertTriangle className="h-4 w-4"/>
                    <AlertTitle>Login Required</AlertTitle>
                    <AlertDescription>
                        Please log in to use the voice input feature.
                    </AlertDescription>
                 </Alert>
             )}
              {isVoiceLoading && ( // Use dedicated voice loading state
                 <div className="flex items-center justify-center pt-4">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
                    <p className="text-muted-foreground">Processing voice input...</p>
                 </div>
              )}
          </CardContent>
         </Card>
       )}


      {/* Display Results Area */}
       {(displayState.items.length > 0 || displayState.error) && (
        <Card className="w-full max-w-2xl mx-auto shadow-lg mt-6">
            <CardHeader>
                <CardTitle className="flex items-center"><List className="mr-2 h-5 w-5 text-primary"/> Extracted Items</CardTitle>
                <CardDescription>Review the items extracted from your input.</CardDescription>
             </CardHeader>
             <CardContent>
                 {displayState.error && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error Processing Estimate</AlertTitle>
                        <AlertDescription>{displayState.error}</AlertDescription>
                    </Alert>
                    )}

                {displayState.items.length > 0 && (
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Type</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Qty</TableHead>
                            <TableHead className="text-right">Unit Cost</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {/* Use the imported EstimateItem type */}
                        {displayState.items.map((item: EstimateItem) => (
                            <TableRow key={item.id}>
                            <TableCell className="capitalize text-xs font-medium">{item.type?.toLowerCase() ?? 'N/A'}</TableCell>
                            <TableCell>{item.description}</TableCell>
                            <TableCell className="text-right">{item.quantity ?? '-'}</TableCell>
                            <TableCell className="text-right">{item.unitCost ? `$${item.unitCost.toFixed(2)}` : '-'}</TableCell>
                            <TableCell className="text-right font-semibold">{item.total ? `$${item.total.toFixed(2)}` : '-'}</TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                )}
             </CardContent>
        </Card>
       )}
    </DashboardLayout>
  );
}
