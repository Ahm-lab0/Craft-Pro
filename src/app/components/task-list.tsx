
// src/components/TaskList.tsx
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, ListTodo } from 'lucide-react';
import { db } from '@/lib/firebase/config'; // Use client SDK for real-time updates
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore'; // Import Timestamp
import { useAuthContext } from '@/contexts/auth-context';
import { TaskItem } from "@/components/task-item"; // Import TaskItem component

// Define the Task interface based on expected Firestore data
interface Task {
    id: string;
    name: string;
    progress?: number;
    start?: Timestamp | Date; // Assuming start/end are Timestamps or Dates
    end?: Timestamp | Date;
    // Add other task fields as needed (dependencies, assignee, etc.)
}


export function TaskList({ projectId }: { projectId: string }) {
    const { user } = useAuthContext();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user?.uid || !db || !projectId) {
            setLoading(false);
            setError("Cannot load tasks: Missing project ID, user, or database connection.");
            return;
        }

        setLoading(true);
        setError(null);
        console.log(`TaskList: Setting up listener for tasks in project ${projectId}`);

        const tasksQuery = query(
            collection(db, "projects", projectId, "tasks"),
            orderBy("start", "asc") // Example ordering, adjust as needed
        );

        const unsubscribe = onSnapshot(tasksQuery, (snapshot) => {
             console.log(`TaskList: Received snapshot with ${snapshot.docs.length} tasks.`);
             // Helper function to safely convert Timestamp or Date
             const convertTimestamp = (ts: any): Date | undefined => {
                if (!ts) return undefined;
                if (ts instanceof Date) return ts;
                if (ts.toDate && typeof ts.toDate === 'function') return ts.toDate();
                return undefined; // Return undefined for invalid formats
            };

             const fetchedTasks = snapshot.docs.map(doc => ({
                id: doc.id,
                name: doc.data().name || 'Unnamed Task',
                progress: doc.data().progress,
                start: convertTimestamp(doc.data().start),
                end: convertTimestamp(doc.data().end),
                // ...doc.data(), // Spread remaining data cautiously
            } as Task)); // Assert type after processing
            setTasks(fetchedTasks);
            setLoading(false);
            setError(null); // Clear error on success
        }, (err) => {
            console.error("Error fetching tasks:", err);
            setError("Failed to load tasks.");
            setLoading(false);
        });

        // Cleanup listener
        return () => {
            console.log("TaskList: Cleaning up listener.");
            unsubscribe();
        }
    }, [projectId, user?.uid]);

    return (
        <Card className="shadow-sm">
            <CardHeader>
                <CardTitle className="flex items-center text-base font-semibold">
                    <ListTodo className="mr-2 h-4 w-4 text-primary"/> Task List
                </CardTitle>
            </CardHeader>
            <CardContent>
                {loading && (
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-3/4" />
                    </div>
                )}
                {error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4"/>
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {!loading && !error && tasks.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No tasks found for this project.</p>
                )}
                {!loading && !error && tasks.length > 0 && (
                    <div className="space-y-2">
                       {tasks.map(task => (
                           // Pass projectId to TaskItem
                           <TaskItem key={task.id} task={task} projectId={projectId} />
                       ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
