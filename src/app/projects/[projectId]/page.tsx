// app/projects/[projectId]/page.tsx
import { ProjectTimeline } from "@/app/components/ProjectTimeline"; // Adjusted import path
import { MilestoneTracker } from "@/app/components/MilestoneTracker"; // Adjusted import path
import { ProjectStatus } from "@/app/components/ProjectStatus"; // Adjusted import path
import { TaskList } from "@/app/components/TaskList"; // Added import for new component
import { getFirebaseAdminApp } from "@/lib/firebase/server"; // Use server SDK
import { getFirestore } from "firebase-admin/firestore"; // Use server SDK Firestore
import { notFound } from "next/navigation"; // Import notFound for 404 handling
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"; // Import Layout
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"; // Import Card

// Define a basic type for the project data fetched server-side
interface ProjectData {
  name: string;
  // Add other fields that might exist
}

// Server component to fetch initial project data
export default async function ProjectDetailPage({
  params,
}: {
  params: { projectId: string };
}) {
  let projectData: ProjectData | null = null;
  let fetchError: string | null = null;

  try {
    const adminApp = getFirebaseAdminApp(); // Get initialized admin app
    const dbAdmin = getFirestore(adminApp); // Get admin Firestore instance
    const projectRef = dbAdmin.collection("projects").doc(params.projectId);
    const projectDoc = await projectRef.get();

    if (!projectDoc.exists) {
       console.log(`Project not found: ${params.projectId}`);
      notFound(); // Trigger 404 if document doesn't exist
    } else {
      projectData = projectDoc.data() as ProjectData; // Cast to ProjectData type
      console.log(`Project found: ${params.projectId}, Name: ${projectData?.name}`);
    }
  } catch (error: any) {
     console.error(`Error fetching project ${params.projectId}:`, error);
     fetchError = `Failed to load project details: ${error.message}`;
     // Allow rendering the page structure even if fetch fails, to show the error
     // Or uncomment `notFound()` below if you want a 404 on fetch error
     // notFound();
  }


  return (
     <DashboardLayout> {/* Wrap content in DashboardLayout */}
        <div className="container mx-auto py-8 space-y-6">
        <div className="flex justify-between items-start mb-4">
            <h1 className="text-2xl md:text-3xl font-bold text-primary">
              {fetchError ? 'Error Loading Project' : (projectData?.name || 'Project Details')}
            </h1>
            {/* ProjectStatus is a client component, cannot be directly used here */}
            {/* Render it within a client boundary or pass projectId to a client wrapper */}
             {!fetchError && params.projectId && (
               <ProjectStatus projectId={params.projectId} />
             )}
        </div>

        {fetchError && (
            <div className="text-destructive bg-destructive/10 p-4 rounded-md">{fetchError}</div>
        )}

        {!fetchError && params.projectId && (
            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    {/* ProjectTimeline likely needs client-side interaction */}
                    <Card className="shadow-sm">
                        <CardHeader>
                             <CardTitle className="text-lg font-semibold">Project Timeline</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <ProjectTimeline projectId={params.projectId} />
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    {/* MilestoneTracker likely needs client-side interaction */}
                     <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold">Milestones</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <MilestoneTracker projectId={params.projectId} />
                        </CardContent>
                     </Card>
                    {/* TaskList needs client-side interaction */}
                    <TaskList projectId={params.projectId} />
                </div>
            </div>
        )}
        </div>
    </DashboardLayout>
  );
}
