// src/app/estimates/new/page.tsx
'use client';

import { useState } from "react";
import { EstimateTemplateList } from "@/components/estimate-template-list";
import { EstimateTemplateForm } from "@/components/estimate-template-form";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input"; // Import Input
import { Label } from "@/components/ui/label"; // Import Label
import { Textarea } from "@/components/ui/textarea"; // Import Textarea
// Assuming EstimateItem type is defined elsewhere, e.g., in types/estimate-types.ts
import type { EstimateItem } from '@/types/estimate-types'; // Import EstimateItem type
// Import Quote type for context (though we're primarily dealing with items here)
import type { Quote } from '@/types/quote';
import { Button } from "@/components/ui/button"; // Import Button
import { db, auth } from "@/lib/firebase/config"; // Import Firebase config
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'; // Import Firestore functions
import { useToast } from "@/hooks/use-toast"; // Import useToast
// Remove generatePublicToken import, use uuid directly
import { useRouter } from 'next/navigation'; // Import router for redirection
import { v4 as uuidv4 } from "uuid"; // Import uuid for token generation

export default function NewEstimatePage() {
  const [items, setItems] = useState<EstimateItem[]>([]); // Use EstimateItem type
  const [clientName, setClientName] = useState(''); // State for client name
  const [estimateDescription, setEstimateDescription] = useState(''); // State for estimate description
  const [saving, setSaving] = useState(false); // State for loading indicator
  const { toast } = useToast();
  const router = useRouter();

  const handleTemplateSaved = () => {
    console.log("Template saved, consider refreshing the list if needed.");
    // Refresh logic would go here if the list component doesn't auto-update
  };

  const handleTemplateSelected = (templateItems: EstimateItem[]) => {
     console.log("Template selected, updating items:", templateItems);
     // Add unique IDs if the template items don't have them
     const itemsWithIds = templateItems.map((item, index) => ({
         ...item,
         id: item.id || `tpl-item-${Date.now()}-${index}`, // Ensure unique ID
     }));
     setItems(itemsWithIds);
     toast({ title: "Template Applied", description: `${itemsWithIds.length} items loaded.` });
  };

  // Function to handle saving the entire new estimate
  const saveEstimate = async () => {
     const user = auth?.currentUser;
     if (!user) {
         toast({ title: "Authentication Error", description: "You must be logged in to save estimates.", variant: "destructive" });
         return;
     }
     if (!db) {
         toast({ title: "Database Error", description: "Cannot connect to the database.", variant: "destructive" });
         return;
     }
     if (!clientName.trim() || !estimateDescription.trim()) {
         toast({ title: "Input Required", description: "Please enter a client name and description.", variant: "destructive" });
         return;
     }
     if (items.length === 0) {
          toast({ title: "Input Required", description: "Please add at least one line item to the estimate.", variant: "destructive" });
          return;
     }

     setSaving(true);
     try {
        // Calculate total from items
        const total = items.reduce((sum, item) => sum + (item.total ?? 0), 0);
        const publicToken = uuidv4(); // Generate unique public token

        // Prepare the new estimate data according to the Quote type
        const newEstimateData: Omit<Quote, 'id' | 'createdAt'> = {
            clientName: clientName.trim(),
            description: estimateDescription.trim(),
            items: items,
            total: total,
            status: 'draft', // Default status
            // Initialize clientApproval and publicToken
            clientApproval: {
                status: 'pending',
                approvedAt: null,
                clientName: '', // Client who approves fills this later
                clientComment: null,
                clientSignatureUrl: null,
            },
            publicToken: publicToken, // Add the generated token
            // Initialize follow-up fields with defaults
            lastRemindedAt: null,
            followUps: {
                enabled: true, // Default to enabled
                intervalDays: 3, // Default interval
            },
            // userId: user.uid, // Store userId if needed for rules/queries directly on the doc
        };

        const estimatesColRef = collection(db, `users/${user.uid}/estimates`);
        const docRef = await addDoc(estimatesColRef, {
            ...newEstimateData,
            createdAt: serverTimestamp() // Use server timestamp for creation date
        });

        toast({ title: "Estimate Saved", description: `New estimate created with ID: ${docRef.id}` });
        // Optionally redirect to the estimates list or the new estimate's detail page
        router.push('/estimates');

     } catch (error: any) {
        console.error("Error saving estimate:", error);
        toast({ title: "Save Failed", description: `Could not save the estimate: ${error.message}`, variant: "destructive" });
     } finally {
        setSaving(false);
     }
  };

  // TODO: Add functions to add/remove/edit items directly in the main form

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6 text-primary">Create New Estimate</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Main Estimate Form */}
          <div className="lg:col-span-2">
             <Card>
                <CardHeader>
                    <CardTitle>Estimate Details</CardTitle>
                    <CardDescription>Fill in the details for the new estimate.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     {/* Client Info */}
                    <div>
                        <Label htmlFor="clientName" className="block text-sm font-medium mb-1">Client Name</Label>
                        <Input
                            id="clientName"
                            value={clientName}
                            onChange={(e) => setClientName(e.target.value)}
                            placeholder="Enter client's name"
                            disabled={saving}
                        />
                    </div>
                    <div>
                         <Label htmlFor="estimateDescription" className="block text-sm font-medium mb-1">Description</Label>
                        <Textarea
                            id="estimateDescription"
                            value={estimateDescription}
                            onChange={(e) => setEstimateDescription(e.target.value)}
                            placeholder="Brief description of the job or estimate"
                            disabled={saving}
                            rows={3}
                        />
                    </div>

                    {/* Item List Section */}
                    <Separator />
                     <h3 className="text-lg font-semibold">Line Items</h3>
                     {items.length === 0 ? (
                         <p className="text-muted-foreground text-sm">No items added yet. Use a template or add items manually.</p>
                     ) : (
                        <div className="space-y-2">
                            {items.map((item, index) => (
                                <div key={item.id || index} className="flex items-center gap-2 border p-2 rounded-md">
                                    <span className="flex-grow truncate text-sm">{item.description}</span>
                                    <span className="text-xs text-muted-foreground">Qty: {item.quantity ?? '-'}</span>
                                    <span className="text-xs text-muted-foreground">Cost: ${item.unitCost?.toFixed(2) ?? '-'}</span>
                                    <span className="text-sm font-medium">Total: ${item.total?.toFixed(2) ?? '-'}</span>
                                     {/* TODO: Add Edit/Remove buttons per item */}
                                </div>
                            ))}
                             <p className="text-right font-bold text-lg mt-4">
                                Grand Total: ${items.reduce((sum, item) => sum + (item.total ?? 0), 0).toFixed(2)}
                             </p>
                        </div>
                     )}
                     {/* TODO: Add Button to manually add a new item line */}


                    {/* Save Button */}
                     <Separator />
                     <div className="flex justify-end mt-4">
                        <Button onClick={saveEstimate} disabled={saving || items.length === 0 || !clientName.trim() || !estimateDescription.trim()}>
                            {saving ? 'Saving...' : 'Save Estimate'}
                         </Button>
                     </div>
                </CardContent>
            </Card>
          </div>

          {/* Right Column: Templates */}
          <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Use Template</CardTitle>
                    <CardDescription>Select an existing template to pre-fill items.</CardDescription>
                </CardHeader>
                 <CardContent>
                    <EstimateTemplateList onTemplateSelect={handleTemplateSelected} />
                 </CardContent>
            </Card>

             <Separator />

            <Card>
                <CardHeader>
                    <CardTitle>Create Template</CardTitle>
                     <CardDescription>Save the current items as a new template.</CardDescription>
                 </CardHeader>
                 <CardContent>
                    <EstimateTemplateForm onTemplateSaved={handleTemplateSaved} />
                </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
