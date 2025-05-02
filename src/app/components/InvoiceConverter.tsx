// app/components/InvoiceConverter.tsx
"use client";
import { useState } from 'react'; // Import useState
import { Button } from "@/components/ui/button";
import { db, auth } from "@/lib/firebase/config"; // Use v9 config import
import { doc, getDoc, setDoc, collection, Timestamp, serverTimestamp } from "firebase/firestore"; // Import v9 functions
import { useToast } from "@/hooks/use-toast"; // Import toast for feedback
import { Loader2, FilePlus } from "lucide-react"; // Import icons

export function InvoiceConverter({ estimateId }: { estimateId: string }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const convertToInvoice = async () => {
    const currentUser = auth?.currentUser; // Get current user safely
    if (!currentUser?.uid) {
        toast({ title: "Authentication Error", description: "You must be logged in to convert estimates.", variant: "destructive"});
        return;
    }
     if (!db) {
        toast({ title: "Database Error", description: "Cannot connect to the database.", variant: "destructive"});
        return;
    }
    if (!estimateId) {
        toast({ title: "Error", description: "Estimate ID is missing.", variant: "destructive"});
        return;
    }

    setLoading(true);
    try {
        // Fetch estimate data using v9 syntax
        const estimateRef = doc(db, "users", currentUser.uid, "estimates", estimateId);
        const estimateDoc = await getDoc(estimateRef);

        if (!estimateDoc.exists()) {
            throw new Error("Estimate not found.");
        }
        const estimateData = estimateDoc.data();

        // Reference to a new document in the invoices collection (auto-generates ID)
        // Note: Assuming invoices are stored at the root, adjust if nested under users
        const invoiceRef = doc(collection(db, "invoices"));

        // Calculate due date (7 days from now)
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 7);

        // Prepare invoice data
        const invoicePayload = {
            estimateId: estimateId, // Link back to estimate
            clientId: estimateData.clientId || null, // Copy client ID if available
            clientName: estimateData.clientName || null, // Copy client name
            status: "draft",
            items: estimateData.items || [], // Copy items
            dueDate: Timestamp.fromDate(dueDate), // Use Firestore Timestamp
            amountDue: estimateData.total || 0,
            amountPaid: 0,
            paymentHistory: [], // Initialize payment history
            createdAt: serverTimestamp(), // Use server timestamp
            updatedAt: serverTimestamp(),
            userId: currentUser.uid // Associate invoice with the user
        };

        // Write the new invoice document
        await setDoc(invoiceRef, invoicePayload);

        toast({ title: "Success", description: `Invoice created from estimate ${estimateId}.` });

        // Optionally: Update the original estimate status
        // await updateDoc(estimateRef, { status: 'invoiced' });

        // Optionally: Redirect user to the new invoice page
        // router.push(`/invoices/${invoiceRef.id}`);

    } catch (error: any) {
        console.error("Error converting estimate to invoice:", error);
        toast({ title: "Conversion Failed", description: error.message || "Could not convert estimate to invoice.", variant: "destructive" });
    } finally {
        setLoading(false);
    }
  };

  return (
    <Button onClick={convertToInvoice} disabled={loading} variant="outline">
      {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FilePlus className="mr-2 h-4 w-4" />}
      {loading ? "Creating..." : "Create Invoice"}
    </Button>
  );
}
