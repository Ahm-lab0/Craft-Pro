// app/projects/[id]/page.tsx
"use client"; // Mark as Client Component due to hook usage

// Use the centralized service hook
import { useProject } from "@/services/project-service"; // Ensure path is correct
// Import components from the correct locations
import { ProjectTimeline } from "@/app/components/ProjectTimeline";
import { MilestoneTracker } from "@/app/components/MilestoneTracker";
import { ProjectStatus } from "@/app/components/ProjectStatus";
import { TaskList } from "@/app/components/TaskList"; // Ensure correct component import
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton"; // For loading state
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // For error state
import { AlertCircle, FolderKanban } from "lucide-react"; // Icon

export default function ProjectPage({ params }: { params: { id: string } }) {
  const projectId = params.id; // Get project ID from params
    console.log("Project ID:", projectId);

  const { project, loading, error } = useProject(projectId); // Use the hook from the service file

  // --- Loading State ---
  if (loading) {
    return (
        <DashboardLayout>
            <div className="container mx-auto py-8 space-y-6">
                 <div className="flex justify-between items-start mb-4">
                    <Skeleton className="h-8 w-1/2" /> {/* Skeleton for Title */}
                    <Skeleton className="h-8 w-32" /> {/* Skeleton for Status */}
                 </div>
                 <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-4">
                        <Card className="shadow-sm"><CardHeader><Skeleton className="h-6 w-1/4 mb-2" /></CardHeader><CardContent><Skeleton className="h-64 w-full rounded-lg" /></CardContent></Card> {/* Skeleton for Timeline */}
                    </div>
                    <div className="space-y-6">
                         <Card className="shadow-sm"><CardHeader><Skeleton className="h-6 w-1/3 mb-2" /></CardHeader><CardContent><Skeleton className="h-48 w-full rounded-lg" /></CardContent></Card> {/* Skeleton for Milestones */}
                         <Card className="shadow-sm"><CardHeader><Skeleton className="h-6 w-1/3 mb-2" /></CardHeader><CardContent><Skeleton className="h-48 w-full rounded-lg" /></CardContent></Card> {/* Skeleton for Tasks */}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
  }

  // --- Error State ---
  if (error) {
    console.error("Error fetching project:", error.message);
      return (
         <DashboardLayout>
            <div className="container mx-auto py-8">
                 <Alert variant="destructive">
                     <AlertCircle className="h-4 w-4"/>
                     <AlertTitle>Error Loading Project</AlertTitle>
                     <AlertDescription>{error.message || "Could not load project details."}</AlertDescription>
                 </Alert>
            </div>
        </DashboardLayout>
      );
  }

  // --- Project Not Found State ---
  if (!project) {
      console.log("Project not found for ID:", projectId);
       return (
         <DashboardLayout>
            <div className="container mx-auto py-8">
                 <Alert variant="default">
                     <FolderKanban className="h-4 w-4"/> {/* Use a relevant icon */}
                     <AlertTitle>Project Not Found</AlertTitle>
                     <AlertDescription>The requested project could not be found or you may not have permission to view it.</AlertDescription>
                 </Alert>
            </div>
        </DashboardLayout>
      );
  }

  // --- Render Project Details ---
  return (
    <DashboardLayout>
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex justify-between items-start mb-4 flex-wrap gap-y-2"> {/* Added flex-wrap */}
          <h1 className="text-2xl md:text-3xl font-bold text-primary">
            {project.name}
          </h1>
          {/* Render ProjectStatus using the projectId */}
          <ProjectStatus projectId={projectId} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {/* ProjectTimeline now uses projectId */}
             <Card className="shadow-sm">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold">Project Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                    <ProjectTimeline projectId={projectId} />
                </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* MilestoneTracker now uses projectId */}
            <Card className="shadow-sm">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold">Milestones</CardTitle>
                </CardHeader>
                <CardContent>
                   <MilestoneTracker projectId={projectId} />
                </CardContent>
            </Card>
            {/* TaskList now uses projectId */}
            <TaskList projectId={projectId} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

    