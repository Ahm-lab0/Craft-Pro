// app/components/estimate-template-form.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Save, Loader2 } from "lucide-react";
import { db, auth } from "@/lib/firebase/config"; // Corrected import path
import { v4 as uuidv4 } from "uuid";
import { collection, doc, setDoc, Timestamp } from 'firebase/firestore'; // Import Firestore functions
import { toast } from 'sonner'; // Use sonner for toasts

// Define a more specific type for items in the template
type EstimateTemplateItem = {
  id: string; // Add a unique ID for React key prop
  description: string;
  quantity: number;
  unitPrice: number; // Consistent naming (or use unitCost if preferred elsewhere)
};

export function EstimateTemplateForm({ onTemplateSaved }: { onTemplateSaved?: () => void }) {
  const [name, setName] = useState("");
  // Initialize with one item having a unique ID
  const [items, setItems] = useState<EstimateTemplateItem[]>([{ id: uuidv4(), description: "", quantity: 1, unitPrice: 0 }]);
  const [loading, setLoading] = useState(false);

  const handleItemChange = (id: string, field: keyof Omit<EstimateTemplateItem, 'id'>, value: string | number) => {
    setItems(currentItems =>
      currentItems.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  const addItem = () => {
    // Add a new item with a unique ID
    setItems([...items, { id: uuidv4(), description: "", quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (id: string) => {
     // Prevent removing the last item
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    } else {
        toast.warning("Cannot remove the last item from the template.");
    }
  };

  const saveTemplate = async () => {
    const uid = auth?.currentUser?.uid; // Safely access uid
    if (!uid) {
      toast.error("You must be logged in to save templates.");
      return;
    }
    if (!name.trim()) {
      toast.error("Template name cannot be empty.");
      return;
    }
    if (items.some(item => !item.description.trim())) {
       toast.error("All item descriptions must be filled.");
       return;
    }
    if (!db) {
       toast.error("Database connection is not available.");
       return;
    }

    setLoading(true);
    const templateId = uuidv4(); // Generate unique ID for the template itself
    try {
        // Construct the correct Firestore path
        const templateRef = doc(db, "users", uid, "estimateTemplates", templateId);

        // Prepare items data for Firestore (remove temporary client-side IDs)
        const itemsToSave = items.map(({ id, ...rest }) => rest);

        await setDoc(templateRef, {
            name: name.trim(),
            items: itemsToSave,
            createdAt: Timestamp.now(), // Use Firestore timestamp
            userId: uid, // Store user ID for potential backend queries/rules
        });

      toast.success(`Template "${name.trim()}" saved successfully!`);
      // Reset form
      setName("");
      setItems([{ id: uuidv4(), description: "", quantity: 1, unitPrice: 0 }]);
      onTemplateSaved?.(); // Notify parent component if needed
    } catch (error: any) {
       console.error("Error saving template:", error);
       toast.error(`Failed to save template: ${error.message}`);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="space-y-4 border rounded-md p-4 shadow-sm bg-card">
      <h3 className="text-lg font-semibold text-card-foreground">Create New Estimate Template</h3>
      <Input
        placeholder="Template Name (e.g., Standard Bathroom Remodel)"
        value={name}
        onChange={e => setName(e.target.value)}
        disabled={loading}
        aria-label="Template Name"
      />
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div key={item.id} className="flex gap-2 items-start"> {/* Use item.id as key */}
            <Textarea
              className="flex-grow resize-none min-h-[40px]" // Allow textarea to grow
              placeholder={`Item ${idx + 1} Description`}
              value={item.description}
              onChange={e => handleItemChange(item.id, "description", e.target.value)}
              disabled={loading}
              rows={1} // Start with one row
              aria-label={`Item ${idx + 1} Description`}
            />
            <Input
              type="number"
              className="w-20"
              placeholder="Qty"
              value={item.quantity}
              onChange={e => handleItemChange(item.id, "quantity", Number(e.target.value) || 0)} // Ensure number, default 0
              min="0" // Prevent negative quantity
              disabled={loading}
              aria-label={`Item ${idx + 1} Quantity`}
            />
            <Input
              type="number"
              className="w-24"
              placeholder="Unit Price"
              value={item.unitPrice}
              onChange={e => handleItemChange(item.id, "unitPrice", Number(e.target.value) || 0)} // Ensure number, default 0
              min="0" // Prevent negative price
              step="0.01" // Allow decimals
              disabled={loading}
              aria-label={`Item ${idx + 1} Unit Price`}
            />
             {items.length > 1 && ( // Show remove button only if more than one item exists
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(item.id)}
                    disabled={loading}
                    aria-label={`Remove Item ${idx + 1}`}
                    className="text-destructive hover:bg-destructive/10"
                >
                    <Plus className="h-4 w-4 rotate-45" /> {/* Use rotated Plus as 'X' */}
                </Button>
             )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
          <Button variant="outline" type="button" onClick={addItem} disabled={loading}>
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Button>
          <Button onClick={saveTemplate} disabled={loading || !name.trim() || items.some(i => !i.description.trim())}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {loading ? "Saving..." : "Save Template"}
          </Button>
      </div>
    </div>
  );
}
