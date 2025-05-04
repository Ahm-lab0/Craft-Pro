// app/components/ProjectTimeline.tsx
"use client";
import React, { useState, useEffect } from 'react'; // Import React, useState, useEffect
// Remove react-timeline-gantt import
// import { Timeline } from "react-timeline-gantt";
// Remove reactfire import
// import { useFirestoreCollectionData } from "reactfire";
import { collection, doc, orderBy, query, updateDoc, onSnapshot, Timestamp } from 'firebase/firestore'; // Import Firestore functions including onSnapshot
import { db } from '@/lib/firebase/config'; // Import the db instance from config
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton for loading state
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'; // Import Alert for errors
import { AlertCircle } from 'lucide-react'; // Import icons
import { LoadingErrorStates } from '@/components/ui/LoadingErrorStates';


interface TaskData {
    id: string; // Added by idField
    name: string;
    start: Timestamp | Date; // Firestore Timestamp or Date
    end: Timestamp | Date; // Firestore Timestamp or Date
    progress: number;
    dependencies?: string[];
    assignee?: string;
}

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
        console.log(`ProjectTimeline: Setting up listener for tasks in project ${projectId}`);

        const tasksQuery = query(
            collection(db, "projects", projectId, "tasks"),
            orderBy("start") // Order tasks by start date
        );

        const unsubscribe = onSnapshot(tasksQuery, (querySnapshot) => {
            console.log(`ProjectTimeline: Received snapshot with ${querySnapshot.docs.length} tasks.`);
             // Helper to convert Timestamp to Date
            const convertTimestamp = (ts: any): Date => ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date());
            const fetchedTasks = querySnapshot.docs.map(doc => ({
                id: doc.id,
                name: doc.data().name || 'Unnamed Task',
                start: convertTimestamp(doc.data().start), // Convert Timestamps
                end: convertTimestamp(doc.data().end),     // Convert Timestamps
                progress: doc.data().progress || 0,
                dependencies: doc.data().dependencies,
                assignee: doc.data().assignee,
            } as TaskData)); // Assert the type after processing
            setTasks(fetchedTasks);
            setLoading(false);
            setError(null); // Clear error on success
        }, (err) => {
            console.error("Error fetching project tasks:", err);
            setError("Failed to load project tasks for the timeline.");
            setLoading(false);
        });

        // Cleanup listener on unmount
        return () => {
            console.log("ProjectTimeline: Cleaning up listener.");
            unsubscribe();
        };

    }, [projectId]); // Rerun effect if projectId changes

    // Remove mapping to TimelineTask as the component is removed
    // const mappedTasks: TimelineTask[] = ...

    // Remove handleDateChange as the component is removed
    // const handleDateChange = async (taskId: string, newStart: Date, newEnd: Date) => { ... };

       const loadingContent = (
        <div className="space-y-2 p-4 border rounded-md">
            <Skeleton className="h-8 w-1/4" /> {/* Title Skeleton */}
            <Skeleton className="h-10 w-full" /> {/* Placeholder for timeline */}
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
        </div>
      );

      const emptyContent =  <p className="text-muted-foreground text-center py-4">No tasks found for this project.</p>;

      const errorContent = "Failed to load project tasks for the timeline.";


    return (
    <LoadingErrorStates loading={loading} error={error} empty={tasks.length == 0} loadingContent={loadingContent} emptyContent={emptyContent} errorContent={errorContent}>
      {tasks.length > 0 && (
        <div className="p-4 border rounded-md shadow-sm bg-card">
            <h3 className="text-lg font-semibold mb-4 text-card-foreground">Project Timeline</h3>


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
                         // Ensure start/end are Date objects before calling toLocaleDateString
                        <li key={task.id} className="text-sm">
                           {task.name} (Start: {task.start instanceof Date ? task.start.toLocaleDateString() : 'Invalid Date'}, End: {task.end instanceof Date ? task.end.toLocaleDateString() : 'Invalid Date'})
                        </li>
                    ))}
                   </ul>
                </div>
             )}
            </div>
            )}
    </LoadingErrorStates>
        </div>
    )
}