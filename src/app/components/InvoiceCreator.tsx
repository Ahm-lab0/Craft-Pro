// app/components/InvoiceCreator.tsx
"use client";
import { Button } from "@/components/ui/button";
import { db, auth } from "@/lib/firebase/config"; // Import db and auth
import { collection, doc, setDoc, serverTimestamp, Timestamp } from "firebase/firestore"; // Import v9 functions
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FilePlus } from "lucide-react";

// Define a basic structure for invoice items
interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total?: number; // Optional calculated total
}

interface InvoiceCreatorProps {
  clientId: string; // Client ID for whom the invoice is created
  // estimateId: string; // Optional: Link back to an estimate
  // Add other necessary props, like initial items if converting from estimate
}

export function InvoiceCreator({ clientId }: InvoiceCreatorProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<InvoiceItem[]>([]); // Example state for items

  // Function to calculate due date (e.g., 7 days from now)
  const calculateDueDate = (): Timestamp => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return Timestamp.fromDate(date);
  };

  // Function to calculate the total amount due based on items
  const calculateTotalDue = (invoiceItems: InvoiceItem[]): number => {
    return invoiceItems.reduce((sum, item) => {
       // Ensure quantity and unitPrice are numbers, default to 0 if not
      const quantity = typeof item.quantity === 'number' ? item.quantity : 0;
      const unitPrice = typeof item.unitPrice === 'number' ? item.unitPrice : 0;
      return sum + (quantity * unitPrice);
    }, 0);
  };

  const createInvoice = async () => {
    const currentUser = auth?.currentUser;
    if (!currentUser) {
      toast({ title: "Authentication Error", description: "You must be logged in.", variant: "destructive" });
      return;
    }
     if (!db) {
       toast({ title: "Database Error", description: "Database not available.", variant: "destructive" });
       return;
     }
    if (!clientId) {
      toast({ title: "Client Error", description: "Client ID is missing.", variant: "destructive" });
      return;
    }
    if (items.length === 0) {
        toast({ title: "Validation Error", description: "Invoice must have at least one item.", variant: "destructive" });
        return;
    }


    setLoading(true);

    try {
      // Reference to a new document in the 'invoices' collection (auto-generates ID)
      // Consider nesting invoices under users: `users/${currentUser.uid}/invoices`
      const invoiceRef = doc(collection(db, "invoices")); // Using root collection for simplicity

      const amountDue = calculateTotalDue(items);

      await setDoc(invoiceRef, {
        clientId: clientId,
        userId: currentUser.uid, // Associate with the user
        items: items, // Array of items
        status: "draft", // Initial status
        createdAt: serverTimestamp(), // Use server timestamp
        updatedAt: serverTimestamp(),
        dueDate: calculateDueDate(),
        amountDue: amountDue,
        amountPaid: 0, // Initialize amount paid
        paymentHistory: [], // Initialize payment history
        // Add other fields as needed (e.g., invoiceNumber, notes)
      });

      toast({ title: "Success", description: `Invoice draft created (ID: ${invoiceRef.id}).` });
      // Optionally clear the form or redirect
      setItems([]); // Clear items after creation

    } catch (error: any) {
      console.error("Error creating invoice:", error);
      toast({ title: "Invoice Creation Failed", description: error.message || "Could not create invoice.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Placeholder for the Invoice form UI implementation
  // You would build a form here to add/edit the 'items' state
  return (
    <div className="p-4 border rounded-md space-y-4">
        <h3 className="text-lg font-semibold">Create New Invoice for Client ID: {clientId}</h3>
        {/* Placeholder: Add UI to manage items */}
        <div className="min-h-[100px] border border-dashed rounded-md flex items-center justify-center text-muted-foreground">
             (Invoice Item Input UI Placeholder)
        </div>
         {/* Display calculated total */}
         <div className="text-right font-semibold">
             Total Due: ${calculateTotalDue(items).toFixed(2)}
         </div>
        <Button onClick={createInvoice} disabled={loading || items.length === 0}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FilePlus className="mr-2 h-4 w-4" />}
            {loading ? "Creating..." : "Create Draft Invoice"}
        </Button>
    </div>
  );
}