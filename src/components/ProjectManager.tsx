// src/components/ProjectManager.tsx
"use client";
import { useState, useEffect } from 'react'; // Import useState and useEffect
import { Button } from "@/components/ui/button";
import { ProjectFileService, FirestoreSync } from "@/services"; // Import services
import { useAuthContext } from "@/contexts/auth-context"; // Use useAuthContext
import type { ProjectFile } from '@/types/project'; // Import ProjectFile type
import { useToast } from '@/hooks/use-toast';
import { Loader2, FolderPlus, FolderOpen } from 'lucide-react'; // Import icons
// Assume ProjectList exists or create a placeholder
import { ProjectList } from './ProjectList'; // Import ProjectList

export function ProjectManager() {
  const { user, loading: authLoading } = useAuthContext(); // Get user and loading state
  const [projects, setProjects] = useState<ProjectFile[]>([]);
  const [isLoading, setIsLoading] = useState(false); // General loading state for operations
  const [loadingCloudProjects, setLoadingCloudProjects] = useState(true); // Specific loading for cloud fetch
  const { toast } = useToast();

  // Fetch cloud projects on mount and when user changes
  useEffect(() => {
    const fetchCloudProjects = async () => {
      if (!user?.uid) {
        setLoadingCloudProjects(false); // Stop loading if no user
        setProjects([]); // Clear projects if user logs out
        return;
      }

      setLoadingCloudProjects(true);
      try {
        const cloudProjects = await FirestoreSync.getCloudProjects(user.uid);
        setProjects(cloudProjects); // Set initial projects from cloud
      } catch (error: any) {
        console.error("Error fetching cloud projects:", error);
        toast({ title: "Error", description: "Could not load cloud projects.", variant: "destructive" });
        setProjects([]); // Clear projects on error
      } finally {
        setLoadingCloudProjects(false);
      }
    };

    if (!authLoading) { // Fetch only after auth state is resolved
        fetchCloudProjects();
    }
  }, [user, authLoading, toast]); // Rerun if user or auth loading state changes

  const handleNewProject = async () => {
    if (!user?.uid) {
        toast({ title: "Authentication Error", description: "You must be logged in to create projects.", variant: "destructive" });
        return;
    }
    setIsLoading(true);
    try {
      const newProjectFile = await ProjectFileService.createNewProject();
      if (newProjectFile) { // Check if user didn't cancel
        const projectToSync = { ...newProjectFile, userId: user.uid }; // Add userId before syncing
        const syncedProject = await FirestoreSync.syncProject(projectToSync);
        setProjects(prevProjects => [...prevProjects, syncedProject]); // Add to local state
        toast({ title: "Project Created", description: `Project "${syncedProject.name}" created and saved locally.` });
        if (!syncedProject.firestoreSync) {
          toast({ title: "Sync Pending", description: `"${syncedProject.name}" will be synced to the cloud later.`, variant: "default" });
        }
      }
    } catch (error: any) {
      console.error("Error creating new project:", error);
      toast({ title: "Error", description: `Failed to create project: ${error.message}`, variant: "destructive" });
    } finally {
        setIsLoading(false);
    }
  };

  const handleOpenProject = async () => {
    setIsLoading(true);
    try {
      const openedResult = await ProjectFileService.openFromDisk();
      if (openedResult) {
         // Check if project already exists in state by ID
         const existingIndex = projects.findIndex(p => p.id === openedResult.project.id);
         if (existingIndex !== -1) {
            // Replace existing project with the newly opened one (potentially updated locally)
            setProjects(prev => {
                const updatedProjects = [...prev];
                updatedProjects[existingIndex] = openedResult.project;
                return updatedProjects;
            });
             toast({ title: "Project Opened", description: `Project "${openedResult.project.name}" reloaded from disk.` });
         } else {
             // Add the new project to the list
             setProjects(prevProjects => [...prevProjects, openedResult.project]);
              toast({ title: "Project Opened", description: `Project "${openedResult.project.name}" opened from disk.` });
         }
         // Optionally trigger a sync after opening, or let user save manually
         // await handleSync(openedResult.project);
      }
    } catch (error: any) {
      console.error("Error opening project:", error);
       toast({ title: "Error", description: `Failed to open project: ${error.message}`, variant: "destructive" });
    } finally {
        setIsLoading(false);
    }
  };

   // Placeholder for a sync function if needed, e.g., after manual changes
   const handleSync = async (project: ProjectFile) => {
       if (!user?.uid) {
           toast({ title: "Auth Error", description: "Cannot sync, user not logged in.", variant: "destructive" });
           return;
       }
        setIsLoading(true);
         try {
            const syncedProject = await FirestoreSync.syncProject({ ...project, userId: user.uid });
             // Update the specific project in the state
             setProjects(prev => prev.map(p => p.id === syncedProject.id ? syncedProject : p));
            toast({ title: "Sync Complete", description: `Project "${syncedProject.name}" synced.` });
         } catch (error: any) {
              console.error("Error syncing project:", error);
              toast({ title: "Sync Error", description: `Failed to sync project: ${error.message}`, variant: "destructive" });
         } finally {
             setIsLoading(false);
         }
   };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button onClick={handleNewProject} disabled={isLoading || authLoading}>
           {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FolderPlus className="mr-2 h-4 w-4" />}
           New Project
        </Button>
        <Button variant="outline" onClick={handleOpenProject} disabled={isLoading || authLoading}>
           {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FolderOpen className="mr-2 h-4 w-4" />}
           Open Project
        </Button>
      </div>

      {/* Pass projects and potentially sync/save handlers to ProjectList */}
      <ProjectList projects={projects} loading={loadingCloudProjects} onSync={handleSync} />
    </div>
  );
}
