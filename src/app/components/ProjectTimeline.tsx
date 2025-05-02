
// app/components/ProjectTimeline.tsx
"use client";
import React, { useState, useEffect } from 'react'; // Import React, useState, useEffect
// Remove react-timeline-gantt import
// import { Timeline } from "react-timeline-gantt";
// Remove reactfire import
// import { useFirestoreCollectionData } from "reactfire";
import { collection, doc, orderBy, query, updateDoc, onSnapshot } from 'firebase/firestore'; // Import Firestore functions including onSnapshot
import { db } from '@/lib/firebase/config'; // Import the db instance from config
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton for loading state
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'; // Import Alert for error state
import { AlertCircle } from 'lucide-react'; // Import icon

// Define the Task interface based on Firestore structure
interface TaskData {
    id: string; // Added by idField
    name: string;
    start: { toDate: () => Date }; // Firestore Timestamp
    end: { toDate: () => Date }; // Firestore Timestamp
    progress: number;
    dependencies?: string[];
    assignee?: string;
}

// Remove TimelineTask interface as it's no longer used
// interface TimelineTask { ... }

export function ProjectTimeline({ projectId }: { projectId: string }) {
    const [tasks, setTasks] = useState<TaskData[]>([]); // State for tasks
    const [loading, setLoading] = useState(true); // State for loading
    const [error, setError] = useState<string | null>(null); // State for errors

    // Validate projectId
    if (!projectId) {
        return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>Project ID is missing.</AlertDescription>
            </Alert>
        );
    }

    // Use useEffect to fetch and listen for task updates
    useEffect(() => {
        if (!db) {
            setError("Firestore DB instance not available.");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        const tasksQuery = query(
            collection(db, "projects", projectId, "tasks"),
            orderBy("start") // Order tasks by start date
        );

        const unsubscribe = onSnapshot(tasksQuery, (querySnapshot) => {
            const fetchedTasks = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            } as TaskData));
            setTasks(fetchedTasks);
            setLoading(false);
        }, (err) => {
            console.error("Error fetching project tasks:", err);
            setError("Failed to load project tasks for the timeline.");
            setLoading(false);
        });

        // Cleanup listener on unmount
        return () => unsubscribe();

    }, [projectId]); // Rerun effect if projectId changes

    // Remove mapping to TimelineTask as the component is removed
    // const mappedTasks: TimelineTask[] = ...

    // Remove handleDateChange as the component is removed
    // const handleDateChange = async (taskId: string, newStart: Date, newEnd: Date) => { ... };

    // Loading State
    if (loading) {
        return (
            <div className="space-y-2 p-4 border rounded-md">
                <Skeleton className="h-8 w-1/4" /> {/* Title Skeleton */}
                <Skeleton className="h-10 w-full" /> {/* Placeholder for timeline */}
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
        );
    }

    // Error State
    if (error) {
        return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error Loading Tasks</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        );
    }

    return (
        <div className="p-4 border rounded-md shadow-sm bg-card">
            <h3 className="text-lg font-semibold mb-4 text-card-foreground">Project Timeline</h3>
            {tasks.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No tasks found for this project.</p>
            ) : (
                // Replace Timeline component with a basic list or placeholder
                <div className="space-y-2">
                   <p className="text-muted-foreground text-sm italic">Timeline component unavailable. Displaying task list:</p>
                   <ul className="list-disc pl-5">
                    {tasks.map(task => (
                        <li key={task.id} className="text-sm">
                            {task.name} (Start: {task.start?.toDate().toLocaleDateString()}, End: {task.end?.toDate().toLocaleDateString()})
                        </li>
                    ))}
                   </ul>
                </div>
            )}
        </div>
    );
}
