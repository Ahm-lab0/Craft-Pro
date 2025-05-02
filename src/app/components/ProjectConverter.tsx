// src/app/components/ProjectConverter.tsx
"use client";
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { db, auth } from "@/lib/firebase/config"; // Use v9 config import
import { doc, getDoc, setDoc, collection, serverTimestamp, Timestamp } from "firebase/firestore"; // Import v9 functions
import { useToast } from "@/hooks/use-toast"; // Import toast for feedback
import { Loader2, Repeat } from "lucide-react"; // Import icons
import type { Quote } from '@/types/quote'; // Import Quote type

// Define a basic Project interface (expand as needed based on your model)
interface ProjectPhase {
  name: string;
  progress: number;
}
interface ProjectData {
    estimateId: string; // Store the original estimate ID
    clientName?: string;
    description?: string;
    total?: number;
    status: "planning" | "execution" | "control" | "closed";
    phases: ProjectPhase[];
    createdAt: Timestamp; // Use Firestore Timestamp
    userId: string;
    // Add other project-specific fields like startDate, endDate if needed
}


export function ProjectConverter({ estimateId, estimateData }: { estimateId: string, estimateData?: Quote | null }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const convertToProject = async () => {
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
        let fetchedEstimateData = estimateData;

        // Fetch estimate data if not provided as prop
        if (!fetchedEstimateData) {
            const estimateRef = doc(db, "users", currentUser.uid, "estimates", estimateId);
            const estimateSnap = await getDoc(estimateRef);
            if (!estimateSnap.exists()) {
                throw new Error("Original estimate not found.");
            }
            fetchedEstimateData = estimateSnap.data() as Quote; // Assuming structure matches Quote
        }

        if (!fetchedEstimateData) {
             throw new Error("Could not retrieve estimate data.");
        }

        // Reference to a new document in the projects collection (auto-generates ID)
        // Note: Assuming projects are stored at the root, adjust if nested under users
        const projectRef = doc(collection(db, "projects"));

        // Prepare project data, copying relevant fields and adding project-specific ones
        const projectPayload: ProjectData = {
            estimateId: estimateId, // Link back to the original estimate
            clientName: fetchedEstimateData.clientName,
            description: fetchedEstimateData.description,
            total: fetchedEstimateData.total,
            status: "planning", // Initial project status
            phases: [ // Default project phases
                { name: "Initiation", progress: 0 },
                { name: "Planning", progress: 0 },
                { name: "Execution", progress: 0 },
                { name: "Closure", progress: 0 }
            ],
            createdAt: serverTimestamp() as Timestamp, // Use server timestamp
            userId: currentUser.uid // Associate project with the user
        };

        // Write the new project document
        await setDoc(projectRef, projectPayload);

        toast({ title: "Success", description: `Estimate ${estimateId} converted to project ${projectRef.id}.` });

        // Optionally: Update the original estimate status or link to the project ID
        // const originalEstimateRef = doc(db, "users", currentUser.uid, "estimates", estimateId);
        // await updateDoc(originalEstimateRef, { status: 'converted', projectId: projectRef.id });

        // Optionally: Redirect user to the new project page
        // router.push(`/projects/${projectRef.id}`);

    } catch (error: any) {
        console.error("Error converting estimate to project:", error);
        toast({ title: "Conversion Failed", description: error.message || "Could not convert estimate.", variant: "destructive" });
    } finally {
        setLoading(false);
    }
  };

  return (
    <Button onClick={convertToProject} disabled={loading} variant="outline">
       {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Repeat className="mr-2 h-4 w-4" />}
      {loading ? "Converting..." : "Convert to Project"}
    </Button>
  );
}
