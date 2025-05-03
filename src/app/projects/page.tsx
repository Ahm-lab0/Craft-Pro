// app/projects/page.tsx
"use client"; // Mark as client component

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, FolderOpen } from "lucide-react";
import { useAuthContext } from "@/contexts/auth-context";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import ProjectCard from "@/app/components/project-card";
import LoadingErrorStates from "@/components/ui/LoadingErrorStates";
import { logError } from "@/lib/error-logging";
import { useAsync } from "@/hooks/useAsync";
import { Project } from "@/types/project";
import { getAllProjects } from "@/services/project-service";

export default function ProjectsPage() { // No props needed
  const { user, loading: authLoading } = useAuthContext();
  const {
    data: projects,
    loading,
    error,
    run,
  } = useAsync<Project[]>();
  useEffect(() => {
    const fetchProjects = async () => {
        try {
          return await getAllProjects(user.uid);
        } catch (err) {
          logError("Error fetching projects:",err)
          throw err
        }
    };

    run(fetchProjects());
  }, [user, authLoading]);


  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-primary">Your Projects</h1>
          {/* Use Next Link and Button component */}
            <Link href="/projects/new">
              <PlusCircle className="mr-2 h-4 w-4" /> New Project
            </Link>
          </Button>
        </div>
        <LoadingErrorStates
          loading={loading || authLoading}
          error={error}
          empty={!loading && !error && (!projects || projects.length === 0)}
        >
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects?.length === 0 &&
              <Card className="text-center p-6 shadow-md border-dashed md:col-span-2 lg:col-span-3">
                  <CardHeader>
                      <CardTitle className="flex justify-center items-center text-muted-foreground">
                          <FolderOpen className="mr-2 h-6 w-6"/> No Projects Found
                      </CardTitle>
                      </CardHeader>
                      <CardContent>
                      <p className="text-muted-foreground mb-4">You haven't created any projects yet.</p>
                      <Button asChild>
                          <Link href="/projects/new"><PlusCircle className="mr-2 h-4 w-4"/> Create Your First Project</Link>
                      </Button>
                  </CardContent>
              </Card>}
              {projects?.map(project => (
                  <ProjectCard key={project.id} project={project} />
              ))}
            </div>
        </LoadingErrorStates>
      </div>
    </DashboardLayout>
  );
}
