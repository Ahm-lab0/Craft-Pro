
'use client';

import React from 'react';
// useFormStatus needs to be imported from 'react-dom'
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom'; // Correct import from 'react-dom'
import { processEstimate, type ProcessEstimateOutput, type EstimateItem } from '@/lib/ai/flow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Loader2, Upload, List } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';

function SubmitButton() {
  const { pending } = useFormStatus(); // This hook is from react-dom
  return (
    <Button type="submit" disabled={pending} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
        </>
      ) : (
        <>
          <Upload className="mr-2 h-4 w-4" /> Process Estimate
        </>
      )}
    </Button>
  );
}

export default function HomePage() {
  // Initialize state correctly matching ProcessEstimateOutputSchema
  const initialState: ProcessEstimateOutput = { items: [], error: null };
  // Use useActionState from React instead of useFormState from react-dom
  const [state, formAction] = useActionState(processEstimate, initialState);

  return (
    <DashboardLayout> {/* Wrap content with DashboardLayout */}
      <h1 className="text-3xl font-bold mb-6 text-primary">Upload Estimate</h1>
      <Card className="w-full max-w-2xl mx-auto shadow-lg">
        <CardHeader>
          <CardTitle>Process Handwritten Estimate</CardTitle>
          <CardDescription>Upload an image of a handwritten estimate to extract line items using AI.</CardDescription>
        </CardHeader>
        <form action={formAction}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="image-upload">Estimate Image</Label>
              <Input
                id="image-upload"
                type="file"
                name="image" // Ensure the name matches what the server action expects
                accept="image/*"
                required
                className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
              />
            </div>

            {/* Display error from the server action state */}
            {state.error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter>
            <SubmitButton />
          </CardFooter>
        </form>

        {/* Display extracted items from the server action state */}
        {state.items.length > 0 && (
          <div className="mt-6 border-t pt-4 px-6 pb-6">
             <h3 className="text-lg font-semibold mb-2 flex items-center"><List className="mr-2 h-5 w-5 text-primary"/> Extracted Items</h3>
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
                  {state.items.map((item: EstimateItem) => ( // Ensure item type is EstimateItem
                    <TableRow key={item.id}>
                      <TableCell className="capitalize text-xs">{item.type.toLowerCase()}</TableCell>
                      <TableCell>{item.description}</TableCell>
                      <TableCell className="text-right">{item.quantity ?? '-'}</TableCell>
                      <TableCell className="text-right">{item.unitCost ? `$${item.unitCost.toFixed(2)}` : '-'}</TableCell>
                      <TableCell className="text-right">{item.total ? `$${item.total.toFixed(2)}` : '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
          </div>
        )}
      </Card>
    </DashboardLayout>
  );
}

