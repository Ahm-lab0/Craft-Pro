// app/projects/page.tsx
"use client"; // Mark as client component

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"; // Import Card
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert
import { PlusCircle, AlertTriangle, FolderOpen } from "lucide-react"; // Import icons
import { db } from "@/lib/firebase/config"; // Use client SDK instance
import { useAuthContext } from "@/contexts/auth-context";
import { collection, getDocs, query, where, orderBy, DocumentData } from "firebase/firestore";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"; // Import layout

// Assuming ProjectCard exists and accepts a project prop like this:
// interface Project { id: string; [key: string]: any; }
// import { ProjectCard } from "@/components/project-card"; // Uncomment if ProjectCard exists

// Temporary ProjectCard placeholder (replace with your actual component)
const ProjectCard = ({ project }: { project: { id: string; [key: string]: any } }) => (
  <Card>
    <CardHeader>
      <CardTitle>{project.name || 'Unnamed Project'}</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-sm text-muted-foreground">Status: {project.status || 'N/A'}</p>
      {/* Add more project details */}
    </CardContent>
  </Card>
);
// End Temporary ProjectCard placeholder

// Define the Project type based on expected Firestore data
interface Project extends DocumentData {
    id: string;
    name: string;
    userId: string;
    status: string;
    // Add other expected fields
}


export default function ProjectsPage() {
  const { user, loading: authLoading } = useAuthContext();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProjects = async () => {
      // Wait for auth state to be resolved and ensure user exists
      if (authLoading) return;
      if (!user?.uid) {
        setError("Please log in to view projects.");
        setLoading(false);
        setProjects([]);
        return;
      }
       if (!db) {
         setError("Database connection not available.");
         setLoading(false);
         return;
       }

      setLoading(true);
      setError(null);
      try {
        const projectsQuery = query(
          collection(db, "projects"),
          where("userId", "==", user.uid), // Filter by the logged-in user's ID
          orderBy("createdAt", "desc") // Example ordering, adjust if needed
        );

        const projectsSnapshot = await getDocs(projectsQuery);
        const fetchedProjects = projectsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...(doc.data() as Omit<Project, 'id'>), // Cast data, excluding id
        }));
        setProjects(fetchedProjects);
      } catch (err: any) {
        console.error("Error fetching projects:", err);
        setError("Failed to load projects. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [user, authLoading]); // Re-fetch when user or authLoading state changes

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-primary">Your Projects</h1>
          {/* Use Next Link and Button component */}
          <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <Link href="/projects/new">
              <PlusCircle className="mr-2 h-4 w-4" /> New Project
            </Link>
          </Button>
        </div>

        {loading || authLoading ? (
          // Loading State
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4 rounded-md" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-1/2 rounded-md" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          // Error State
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : projects.length === 0 ? (
           // Empty State
           <Card className="text-center p-6 shadow-md border-dashed md:col-span-2 lg:col-span-3">
              <CardHeader>
                  <CardTitle className="flex justify-center items-center text-muted-foreground">
                      <FolderOpen className="mr-2 h-6 w-6"/> No Projects Found
                  </CardTitle>
              </CardHeader>
              <CardContent>
                  <p className="text-muted-foreground mb-4">You haven't created any projects yet.</p>
                  <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
                      <Link href="/projects/new"><PlusCircle className="mr-2 h-4 w-4"/> Create Your First Project</Link>
                  </Button>
              </CardContent>
          </Card>
        ) : (
          // Projects List
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map(project => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
