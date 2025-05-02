// src/components/project-card.tsx
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge'; // Import Badge
import { Button } from '@/components/ui/button'; // Import Button
import { Calendar, FolderKanban } from 'lucide-react'; // Icons

// Define the structure of the project prop
interface Project {
  id: string;
  name: string;
  status: "planning" | "execution" | "control" | "closed";
  startDate?: { toDate: () => Date }; // Handle potential Firestore Timestamps
  endDate?: { toDate: () => Date };
  // Add other fields you want to display
}

// Helper to get badge variant based on status
const getStatusBadgeVariant = (status?: Project['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'planning': return "secondary";
      case 'execution': return "default"; // Primary color for active execution
      case 'control': return "outline";
      case 'closed': return "outline"; // Or maybe "success" variant if you add one
      default: return "outline";
    }
};

export default function ProjectCard({ project }: { project: Project }) {
   const startDateStr = project.startDate?.toDate ? project.startDate.toDate().toLocaleDateString() : 'N/A';
   const endDateStr = project.endDate?.toDate ? project.endDate.toDate().toLocaleDateString() : 'N/A';

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col justify-between">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-primary flex items-center">
          <FolderKanban className="h-5 w-5 mr-2" /> {project.name || 'Unnamed Project'}
        </CardTitle>
        <CardDescription className="flex items-center text-xs text-muted-foreground">
            <Calendar className="h-3 w-3 mr-1" /> {startDateStr} - {endDateStr}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Badge variant={getStatusBadgeVariant(project.status)} className="capitalize">
          {project.status}
        </Badge>
        {/* Add more details like phases or progress */}
      </CardContent>
       <CardFooter className="flex justify-end">
          <Button asChild variant="outline" size="sm">
             <Link href={`/projects/${project.id}`}>View Details</Link>
          </Button>
       </CardFooter>
    </Card>
  );
}
