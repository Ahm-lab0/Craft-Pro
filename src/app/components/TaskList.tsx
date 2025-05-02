// src/app/components/TaskList.tsx
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, ListTodo } from 'lucide-react';
import { db } from '@/lib/firebase/config'; // Use client SDK for real-time updates
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { useAuthContext } from '@/contexts/auth-context';

interface Task {
    id: string;
    name: string;
    progress?: number;
    // Add other task fields as needed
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

        const tasksQuery = query(
            collection(db, "projects", projectId, "tasks"),
            orderBy("name") // Example ordering, adjust as needed
        );

        const unsubscribe = onSnapshot(tasksQuery, (snapshot) => {
            const fetchedTasks = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            } as Task));
            setTasks(fetchedTasks);
            setLoading(false);
        }, (err) => {
            console.error("Error fetching tasks:", err);
            setError("Failed to load tasks.");
            setLoading(false);
        });

        return () => unsubscribe();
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
                    <ul className="space-y-2 list-disc list-inside">
                        {tasks.map(task => (
                            <li key={task.id} className="text-sm">
                                {task.name} {task.progress !== undefined ? `(${task.progress}%)` : ''}
                                {/* Add buttons or links for task actions */}
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
