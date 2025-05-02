// app/projects/new/page.tsx
"use client";
import { ProjectForm } from "@/components/project-form"; // Import the form component
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"; // Import Card
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"; // Import Layout

export default function NewProjectPage() {
  const router = useRouter();

  const handleSuccess = (projectId: string) => {
    console.log(`Project created successfully with ID: ${projectId}. Redirecting...`);
    router.push(`/projects/${projectId}`);
  };

  return (
     <DashboardLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6 text-primary">Create New Project</h1>
        <Card className="max-w-2xl mx-auto shadow-lg">
            <CardHeader>
                <CardTitle>Project Details</CardTitle>
            </CardHeader>
            <CardContent>
                <ProjectForm onSuccess={handleSuccess} />
            </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
