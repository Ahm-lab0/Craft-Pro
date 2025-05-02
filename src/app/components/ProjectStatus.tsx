
// app/components/ProjectStatus.tsx
"use client";
import { useState, useEffect } from 'react'; // Import React hooks
import { Badge } from "@/components/ui/badge";
import { doc, onSnapshot, updateDoc } from 'firebase/firestore'; // Import Firestore functions
import { db } from '@/lib/firebase/config'; // Import db instance
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // Use ShadCN Select
import { toast } from 'sonner'; // For feedback
import { Skeleton } from '@/components/ui/skeleton'; // For loading state

// Define project status type
type ProjectStatusType = "planning" | "execution" | "control" | "closed";

// Define styles for badges based on status
const statusStyles: Record<ProjectStatusType, string> = {
  planning: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100", // Added border and hover
  execution: "bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100",
  control: "bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100",
  closed: "bg-green-100 text-green-800 border-green-200 hover:bg-green-100"
};

interface ProjectData {
    status: ProjectStatusType;
    // Add other fields if needed by the component
}

export function ProjectStatus({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId || !db) {
        setError("Project ID or database connection is missing.");
        setLoading(false);
        return;
    }

    setLoading(true);
    setError(null);
    console.log(`ProjectStatus: Setting up listener for project ${projectId}`);
    const projectRef = doc(db, "projects", projectId);

    const unsubscribe = onSnapshot(projectRef, (docSnap) => {
      if (docSnap.exists()) {
        // Basic validation of status field
        const data = docSnap.data();
        const status = data.status as ProjectStatusType;
         console.log(`ProjectStatus: Received status update: ${status}`);
        if (['planning', 'execution', 'control', 'closed'].includes(status)) {
             setProject({ status });
             setError(null); // Clear error on success
        } else {
             console.warn(`Invalid project status received: ${status}. Defaulting to 'planning'.`);
             setProject({ status: 'planning' }); // Default to 'planning' on invalid status
             setError(`Invalid status '${status}' found for project.`);
        }
      } else {
        console.warn(`ProjectStatus: Project document ${projectId} not found.`);
        setError("Project not found.");
        setProject(null);
      }
      setLoading(false);
    }, (err) => {
        console.error("Error fetching project status:", err);
        setError("Failed to load project status.");
        setLoading(false);
    });

    // Cleanup listener on unmount
    return () => {
       console.log("ProjectStatus: Cleaning up listener.");
       unsubscribe();
    }
  }, [projectId]);

  const updateStatus = async (newStatus: ProjectStatusType) => {
    if (!projectId || !db) {
        toast.error("Cannot update status: Project ID or database unavailable.");
        return;
    }
    const projectRef = doc(db, "projects", projectId);
    try {
        console.log(`ProjectStatus: Updating status for ${projectId} to ${newStatus}`);
        await updateDoc(projectRef, { status: newStatus });
        toast.success(`Project status updated to ${newStatus}`);
        // UI will update via the onSnapshot listener, no need to setProject here
    } catch (err: any) {
        console.error("Error updating project status:", err);
        toast.error(`Failed to update status: ${err.message}`);
    }
  };

  if (loading) {
      return <Skeleton className="h-8 w-32 rounded-md" />; // Loading skeleton
  }

  if (error) {
      return <Badge variant="destructive">{error}</Badge>; // Display error
  }

  if (!project) {
      return <Badge variant="secondary">No Project Data</Badge>; // Handle case where project is null
  }

  return (
    <div className="flex gap-2 items-center">
      {/* Display current status */}
      <Badge className={`${statusStyles[project.status]} capitalize font-medium`}>
        {project.status}
      </Badge>

      {/* Status update dropdown */}
      <Select
        value={project.status}
        onValueChange={(value: ProjectStatusType) => updateStatus(value)}
      >
        <SelectTrigger className="w-[150px] h-8 text-xs capitalize">
          <SelectValue placeholder="Change Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="planning" className="capitalize text-xs">Planning</SelectItem>
          <SelectItem value="execution" className="capitalize text-xs">Execution</SelectItem>
          <SelectItem value="control" className="capitalize text-xs">Control</SelectItem>
          <SelectItem value="closed" className="capitalize text-xs">Closed</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
