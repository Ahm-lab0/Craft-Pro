// src/components/ProjectList.tsx
"use client";
import type { ProjectFile } from '@/types/project'; // Import ProjectFile type
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card'; // Import Card components
import { Button } from './ui/button'; // Import Button
import { Skeleton } from './ui/skeleton'; // Import Skeleton
import { Cloud, CloudOff, Loader2 } from 'lucide-react'; // Added CloudOff icons

interface ProjectListProps {
    projects: ProjectFile[];
    loading: boolean; // Indicate initial loading state
    onSync?: (project: ProjectFile) => Promise<void>; // Optional sync callback
    // Add handlers for delete, rename etc. if needed
}

export function ProjectList({ projects, loading, onSync }: ProjectListProps) {

    if (loading) {
        return (
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                    <Card key={i}>
                        <CardHeader>
                           <Skeleton className="h-6 w-3/4 rounded-md" />
                           <Skeleton className="h-4 w-1/2 mt-1 rounded-md" />
                        </CardHeader>
                        <CardContent>
                           <Skeleton className="h-4 w-full rounded-md" />
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                           <Skeleton className="h-8 w-16 rounded-md" />
                           <Skeleton className="h-8 w-16 rounded-md" />
                        </CardFooter>
                    </Card>
                ))}
            </div>
        );
    }

    if (!projects || projects.length === 0) {
        return <p className="text-muted-foreground text-center py-4">No projects found. Create or open a project to get started.</p>;
    }

    // Helper to safely format dates
    const formatDate = (date: Date | undefined): string => {
        if (!date) return 'N/A';
        try {
            // Check if it's already a Date object
            if (date instanceof Date) {
                return date.toLocaleDateString();
            }
            // Attempt to create a Date object if it's something else (like a string or timestamp)
            const dateObj = new Date(date);
            return isNaN(dateObj.getTime()) ? 'Invalid Date' : dateObj.toLocaleDateString();
        } catch (e) {
            console.error("Error formatting date:", e);
            return 'Invalid Date';
        }
    };

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
                <Card key={project.id} className="p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
                    <h3 className="font-medium truncate">{project.name || 'Unnamed Project'}</h3>
                    <div className="mt-2 text-sm text-muted-foreground">
                        <p>Created: {formatDate(project.created)}</p>
                        <p>Modified: {formatDate(project.modified)}</p>
                        <div className="mt-2 flex items-center gap-2">
                            {project.firestoreSync ? (
                                <span className="text-green-600 flex items-center gap-1"><Cloud className="h-3 w-3" /> Synced</span>
                            ) : (
                                <span className="text-yellow-600 flex items-center gap-1"><CloudOff className="h-3 w-3" /> Local Only</span>
                            )}
                        </div>
                    </div>
                    {/* Optionally add footer with actions like Sync */}
                    {onSync && !project.firestoreSync && (
                         <CardFooter className="p-0 pt-4 flex justify-end">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onSync(project)}
                            >
                                Sync Now
                            </Button>
                        </CardFooter>
                     )}
                </Card>
            ))}
        </div>
    );
}
