
// src/app/estimates/new/page.tsx
'use client'; // Add 'use client' directive because we are using useState

import { useState } from "react";
import { EstimateTemplateList } from "@/components/estimate-template-list";
import { EstimateTemplateForm } from "@/components/estimate-template-form";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"; // Import DashboardLayout
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"; // Import Card components
import { Separator } from "@/components/ui/separator"; // Import Separator

// Define a more specific type for items if possible, otherwise use 'any'
// Assuming EstimateItem type is defined elsewhere, e.g., in types/estimate-types.ts
import type { EstimateItem } from '@/types/estimate-types';


export default function NewEstimatePage() {
  // Use a more specific type if available, fallback to any[]
  const [items, setItems] = useState<EstimateItem[]>([]);

  // Function to handle refreshing the template list (placeholder)
  const handleTemplateSaved = () => {
    console.log("Template saved, consider refreshing the list if needed.");
    // In a real app, you might trigger a re-fetch or update the state managing the list
  };

  // Function to handle template selection and update the main form items
  const handleTemplateSelected = (templateItems: EstimateItem[]) => {
     console.log("Template selected, updating items:", templateItems);
     // You might want to merge or replace existing items based on requirements
     // For now, it replaces the current items
     setItems(templateItems);
     // TODO: Populate the main estimate form fields with these items
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6 text-primary">Create New Estimate</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Main Estimate Form (Placeholder for now) */}
          <div className="lg:col-span-2">
             <Card>
                <CardHeader>
                    <CardTitle>Estimate Details</CardTitle>
                    <CardDescription>Fill in the details for the new estimate.</CardDescription>
                </CardHeader>
                <CardContent>
                    {/* TODO: Build the main estimate form here */}
                    <p className="text-muted-foreground mb-4">Main estimate form area.</p>

                    {/* Display items from selected template */}
                    {items.length > 0 && (
                        <div className="mt-6 border-t pt-4">
                            <h3 className="font-semibold mb-2">Selected Items:</h3>
                            <ul className="list-disc pl-5 space-y-1 text-sm">
                                {items.map((item, index) => (
                                    <li key={item.id || index}>
                                        {item.description} - Qty: {item.quantity ?? 'N/A'}, Unit Price: ${item.unitCost?.toFixed(2) ?? 'N/A'}
                                     </li>
                                ))}
                            </ul>
                        </div>
                    )}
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
                    {/* Pass handleTemplateSaved or a function to trigger list refresh */}
                    <EstimateTemplateForm onTemplateSaved={handleTemplateSaved} />
                </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
