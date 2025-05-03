tsx
import { Project } from '@/types/project';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer">
      <CardHeader>
        <CardTitle>{project.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Client: {project.clientName}
        </p>
      </CardContent>
    </Card>
  );
}