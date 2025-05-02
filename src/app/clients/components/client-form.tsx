// app/clients/components/client-form.tsx
"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"; // Import ShadCN Form components
import { db, auth } from "@/lib/firebase/config"; // Import client SDK instances
import { doc, setDoc, Timestamp, serverTimestamp } from "firebase/firestore"; // Import Firestore functions
import { useRouter } from 'next/navigation'; // For redirecting after save
import { useToast } from '@/hooks/use-toast'; // For user feedback
import { Loader2, Save } from "lucide-react"; // Import icons
import { useState } from "react"; // For loading state

// Define the Client interface based on the Firestore structure
interface ClientData {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  company?: string;
  createdAt?: Timestamp | Date; // Allow Date for initial set, Timestamp from Firestore
  lastContacted?: Timestamp | Date;
  notes?: string;
  linkedEstimates?: string[];
}

// Define the Zod schema for form validation
const clientSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  // Use refine for optional email validation
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  // Basic phone validation (allow various formats or make stricter)
  phone: z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});

// Type for form values inferred from Zod schema
type ClientFormValues = z.infer<typeof clientSchema>;

interface ClientFormProps {
  client?: ClientData & { id?: string }; // Optional client data for editing
  onSave?: () => void; // Optional callback after saving
}

export function ClientForm({ client, onSave }: ClientFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const currentUser = auth?.currentUser; // Get current user

  // Initialize react-hook-form
  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: { // Set default values from client prop or empty strings
      name: client?.name || "",
      email: client?.email || "",
      phone: client?.phone || "",
      company: client?.company || "",
      address: client?.address || "",
      notes: client?.notes || "",
    },
  });

  const onSubmit = async (data: ClientFormValues) => {
    if (!currentUser?.uid) {
      toast({ title: "Error", description: "You must be logged in to save clients.", variant: "destructive" });
      return;
    }
     if (!db) {
       toast({ title: "Error", description: "Database connection is not available.", variant: "destructive" });
       return;
     }

    setLoading(true);
    try {
      // Prepare data for Firestore
      const clientData: Partial<ClientData> = { // Use Partial as we merge or create
        ...data,
        // Use serverTimestamp for new clients, keep existing for updates
        createdAt: client?.createdAt || serverTimestamp(),
        lastContacted: serverTimestamp(), // Always update last contacted time
      };

      // Determine the document path
      // If client.id exists, update; otherwise, create a new doc (let Firestore generate ID)
      const docRef = client?.id
        ? doc(db, "users", currentUser.uid, "clients", client.id)
        : doc(collection(db, "users", currentUser.uid, "clients")); // Reference to new doc if creating

      // Use setDoc with merge: true for create/update
      await setDoc(docRef, clientData, { merge: true });

      toast({
        title: "Success",
        description: `Client ${client?.id ? 'updated' : 'added'} successfully.`,
      });

      onSave?.(); // Call optional callback

      // Optionally redirect after save
      if (!client?.id) { // If it was a new client
        router.push('/clients'); // Redirect to the clients list
      } else {
        router.refresh(); // Refresh current page data if editing
      }

    } catch (error: any) {
      console.error("Error saving client:", error);
      toast({
        title: "Error Saving Client",
        description: error.message || "Could not save client details.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Client Name <span className="text-destructive">*</span></FormLabel>
              <FormControl>
                <Input placeholder="Enter client's full name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="company"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Company (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="Client's company name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email (Optional)</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="client@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="(123) 456-7890" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
         </div>
         <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Address (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="Client's address" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (Optional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Add any relevant notes about the client..." rows={4} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          {client?.id ? "Update Client" : "Add Client"}
        </Button>
      </form>
    </Form>
  );
}
