
'use client';

import React, { useState } from 'react';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { processEstimateImage, type ProcessEstimateOutput, type EstimateItem } from '@/ai/flows/process-estimate-image'; // Import image processing
import { extractItemsFromTextFlow, type ExtractItemsInput } from '@/ai/flows/extract-items-from-text'; // Import text extraction flow
import VoiceRecorder from '@/components/VoiceRecorder'; // Import VoiceRecorder
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Loader2, Upload, List, AudioLines } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { useToast } from "@/hooks/use-toast";
import { runFlow } from '@genkit-ai/next/client'; // Corrected import path for Next.js client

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
  const imageInitialState: ProcessEstimateOutput = { items: [], error: null };
  const [imageState, imageFormAction] = useActionState(processEstimateImage, imageInitialState);
  const [extractedItems, setExtractedItems] = useState<EstimateItem[]>([]);
  const [processingText, setProcessingText] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [activeInputMethod, setActiveInputMethod] = useState<'image' | 'voice'>('image'); // 'image' or 'voice'

  // Function to handle transcription result from VoiceRecorder
  const handleTranscription = async (text: string) => {
    if (!text.trim()) {
        toast({ title: "Transcription Empty", description: "No text was transcribed from the audio.", variant: "destructive" });
        return;
    }
    console.log("Transcription received:", text);
    setProcessingText(true);
    setProcessingError(null); // Clear previous errors
    setExtractedItems([]); // Clear previous items

    const input: ExtractItemsInput = { transcribedText: text };

    try {
      // Call the Genkit flow using runFlow on the client-side
      const result = await runFlow<typeof ExtractItemsInput, ProcessEstimateOutput>(
        'extractItemsFromTextFlow', // Name defined in ai.defineFlow
        input
      );

      if (result.error) {
        throw new Error(result.error);
      }

      setExtractedItems(result.items);
      toast({ title: "Extraction Successful", description: `Extracted ${result.items.length} items from voice input.` });

    } catch (error: any) {
      console.error("Error calling text extraction flow:", error);
      setProcessingError(error.message || "Failed to extract items from transcribed text.");
      toast({ title: "Extraction Failed", description: error.message || "An error occurred.", variant: "destructive" });
    } finally {
      setProcessingText(false);
    }
  };

  // Determine which state to use for displaying items/errors
  const displayState = activeInputMethod === 'image' ? imageState : { items: extractedItems, error: processingError };
  const isLoading = activeInputMethod === 'voice' && processingText;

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
          <form action={imageFormAction}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="image-upload">Estimate Image</Label>
                <Input
                  id="image-upload"
                  type="file"
                  name="image"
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
            <CardDescription>Record your estimate items verbally. The system will transcribe and extract them.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <VoiceRecorder onTranscribe={handleTranscription} />
              {isLoading && (
                 <div className="flex items-center justify-center pt-4">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
                    <p className="text-muted-foreground">Processing transcription...</p>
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
