// src/components/ProjectList.tsx
"use client";
import type { ProjectFile } from '@/types/project';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import { Cloud, CloudOff, Loader2 } from 'lucide-react'; // Added CloudOff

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
                           <Skeleton className="h-6 w-3/4" />
                           <Skeleton className="h-4 w-1/2 mt-1" />
                        </CardHeader>
                        <CardContent>
                           <Skeleton className="h-4 w-full" />
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                           <Skeleton className="h-8 w-16" />
                           <Skeleton className="h-8 w-16" />
                        </CardFooter>
                    </Card>
                ))}
            </div>
        );
    }

    if (projects.length === 0) {
        return <p className="text-muted-foreground text-center py-4">No projects found. Create or open a project to get started.</p>;
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
                <Card key={project.id} className="flex flex-col justify-between shadow-sm">
                     <CardHeader>
                        <CardTitle className="text-lg">{project.name}</CardTitle>
                         <CardDescription>
                            Last Modified: {project.modified ? new Date(project.modified).toLocaleString() : 'N/A'}
                         </CardDescription>
                    </CardHeader>
                    <CardContent>
                         {/* Display more project details if needed */}
                         <p className="text-sm text-muted-foreground">ID: {project.id}</p>
                    </CardContent>
                    <CardFooter className="flex justify-between items-center">
                        {/* Sync Status Indicator */}
                         <span className={`text-xs flex items-center gap-1 ${project.firestoreSync ? 'text-green-600' : 'text-yellow-600'}`}>
                             {project.firestoreSync
                                ? <><Cloud className="h-3 w-3" /> Synced</>
                                : <><CloudOff className="h-3 w-3" /> Sync Pending</>
                             }
                         </span>
                         <div className="flex gap-2">
                             {/* Add Open/Edit button */}
                             {/* <Button variant="outline" size="sm">Open</Button> */}
                             {/* Sync Button */}
                             {onSync && !project.firestoreSync && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onSync(project)}
                                    // Add loading state if the sync handler provides it
                                    // disabled={isSyncing}
                                >
                                    {/* {isSyncing ? <Loader2 className="mr-1 h-3 w-3 animate-spin"/> : null} */}
                                    Sync Now
                                </Button>
                            )}
                         </div>
                    </CardFooter>
                </Card>
            ))}
        </div>
    );
}
