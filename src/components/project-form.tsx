// components/project-form.tsx
"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label"; // Import Label
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"; // Import ShadCN Form components
import { db, auth } from "@/lib/firebase/config"; // Correct import path
import { collection, addDoc, serverTimestamp } from "firebase/firestore"; // Import v9+ functions
import { useToast } from "@/hooks/use-toast"; // Import toast
import { Loader2 } from "lucide-react"; // Import Loader icon
import { useState } from "react"; // Import useState for loading

// Schema for validation
// Use coerce.date() for better handling of datetime-local input
const projectSchema = z.object({
  name: z.string().min(2, { message: "Project name must be at least 2 characters." }),
  // Use string inputs for datetime-local and coerce them to dates
  startDate: z.string().pipe(z.coerce.date({ invalid_type_error: "Invalid start date/time." })),
  endDate: z.string().pipe(z.coerce.date({ invalid_type_error: "Invalid end date/time." })),
}).refine(data => data.endDate > data.startDate, {
    message: "End date must be after start date.",
    path: ["endDate"], // Attach error to endDate field
});


// Define the props for the component
export interface ProjectFormProps {
  onSuccess: (id: string) => void;
}

export function ProjectForm({ onSuccess }: ProjectFormProps) {
  const form = useForm<z.infer<typeof projectSchema>>({
    resolver: zodResolver(projectSchema),
     // Initialize default values if needed, e.g., for dates
     // defaultValues: { startDate: new Date(), endDate: ... }
  });
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data: z.infer<typeof projectSchema>) => {
    setLoading(true);
    const currentUser = auth?.currentUser; // Get current user safely

    if (!currentUser) {
      toast({ title: "Authentication Error", description: "You must be logged in.", variant: "destructive" });
      setLoading(false);
      return;
    }
    if (!db) {
      toast({ title: "Database Error", description: "Database not available.", variant: "destructive" });
      setLoading(false);
      return;
    }

    try {
      // Use v9+ modular syntax for adding documents
      const projectRef = await addDoc(collection(db, "projects"), {
        name: data.name,
        startDate: data.startDate, // Store as JavaScript Date objects
        endDate: data.endDate,
        userId: currentUser.uid, // Associate with user
        status: "planning", // Initial status
        createdAt: serverTimestamp(), // Use server timestamp
        updatedAt: serverTimestamp(),
         // Initialize phases if needed
         phases: [
            { name: "Initiation", progress: 0 },
            { name: "Planning", progress: 0 },
            { name: "Execution", progress: 0 },
            { name: "Closure", progress: 0 }
         ],
      });

      toast({ title: "Success", description: `Project "${data.name}" created.` });
      onSuccess(projectRef.id); // Call callback with the new project ID

    } catch (error: any) {
      console.error("Error creating project:", error);
      toast({ title: "Error", description: `Failed to create project: ${error.message}`, variant: "destructive" });
    } finally {
       setLoading(false);
    }
  };

  return (
     // Use ShadCN Form component for structure and accessibility
     <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-xl">
        <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Project Name <span className="text-destructive">*</span></FormLabel>
                <FormControl>
                <Input placeholder="Enter project name" {...field} required />
                </FormControl>
                <FormMessage />
            </FormItem>
            )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                <FormItem>
                    <FormLabel>Start Date & Time <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                    {/* Render as string for datetime-local, react-hook-form handles conversion */}
                    <Input type="datetime-local" {...field} value={field.value instanceof Date ? field.value.toISOString().slice(0, 16) : field.value || ''} required />
                    </FormControl>
                    <FormMessage />
                </FormItem>
                )}
            />

             <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                <FormItem>
                    <FormLabel>End Date & Time <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                    <Input type="datetime-local" {...field} value={field.value instanceof Date ? field.value.toISOString().slice(0, 16) : field.value || ''} required />
                    </FormControl>
                    <FormMessage />
                </FormItem>
                )}
            />
        </div>

        <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? "Creating..." : "Create Project"}
        </Button>
        </form>
    </Form>
  );
}
