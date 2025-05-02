// src/components/TaskList.tsx
"use client";
import { useFirestoreCollectionData } from "reactfire"; // Import reactfire hook
import { TaskItem } from "@/components/task-item"; // Import TaskItem component
import { db } from "@/lib/firebase/config"; // Use client SDK for real-time updates
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'; // Import Card components
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'; // Import Alert
import { AlertCircle, ListTodo } from 'lucide-react'; // Import icons
import { useAuthContext } from '@/contexts/auth-context';
import { useState, useEffect } from 'react'; // Import useState/useEffect for handling reactfire loading/error

// Define the Task interface based on expected Firestore data
interface Task {
    id: string;
    name: string;
    progress?: number;
    start?: { toDate: () => Date }; // Assuming start/end are Timestamps
    end?: { toDate: () => Date };
    // Add other task fields as needed (dependencies, assignee, etc.)
}

export function TaskList({ projectId }: { projectId: string }) {
    const { user } = useAuthContext();
    const [tasksLoading, setTasksLoading] = useState(true); // Manage loading state

    // Ensure projectId and user are available before querying
    const tasksQuery = user?.uid && projectId ? query(
            collection(db, "projects", projectId, "tasks"),
            orderBy("start", "asc") // Order by start date
        ) : null; // Pass null if query cannot be constructed yet

    const { status, data: tasks, error } = useFirestoreCollectionData<Task>(
        tasksQuery!, // Use non-null assertion as the component logic handles the null case
        {
            idField: "id", // Automatically adds the document ID to the data object
            // Optional: Subscribe to real-time updates
            // subscribe: true,
        }
    );

     // Update loading state based on reactfire status
     useEffect(() => {
        if (status !== 'loading') {
            setTasksLoading(false);
        } else {
            setTasksLoading(true);
        }
    }, [status]);

    // Handle loading and error states from reactfire
     if (tasksLoading || status === 'loading') {
        return (
            <Card className="shadow-sm">
                <CardHeader>
                    <CardTitle className="flex items-center text-base font-semibold">
                        <ListTodo className="mr-2 h-4 w-4 text-primary"/> Task List
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-3/4" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (error) {
        console.error("Error fetching tasks:", error);
         return (
            <Card className="shadow-sm">
                <CardHeader>
                     <CardTitle className="flex items-center text-base font-semibold">
                         <ListTodo className="mr-2 h-4 w-4 text-primary"/> Task List
                     </CardTitle>
                 </CardHeader>
                 <CardContent>
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4"/>
                        <AlertTitle>Error Loading Tasks</AlertTitle>
                        <AlertDescription>{error.message || "Failed to load tasks."}</AlertDescription>
                    </Alert>
                 </CardContent>
            </Card>
        );
    }

    if (!tasks || tasks.length === 0) {
         return (
            <Card className="shadow-sm">
                 <CardHeader>
                     <CardTitle className="flex items-center text-base font-semibold">
                         <ListTodo className="mr-2 h-4 w-4 text-primary"/> Task List
                     </CardTitle>
                 </CardHeader>
                 <CardContent>
                    <p className="text-sm text-muted-foreground text-center py-4">No tasks found for this project.</p>
                 </CardContent>
            </Card>
        );
    }

    // Render the list using TaskItem
    return (
        <Card className="shadow-sm">
             <CardHeader>
                <CardTitle className="flex items-center text-base font-semibold">
                    <ListTodo className="mr-2 h-4 w-4 text-primary"/> Task List
                </CardTitle>
            </CardHeader>
            <CardContent>
                 <div className="space-y-2">
                    {tasks.map(task => (
                        // Ensure TaskItem component exists and accepts these props
                        <TaskItem key={task.id} task={task} projectId={projectId} />
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}


// Placeholder TaskItem - Replace with your actual implementation
const TaskItem = ({ task, projectId }: { task: Task, projectId: string }) => {
    return (
        <div className="p-2 border rounded text-sm flex justify-between items-center">
            <span>{task.name}</span>
            {task.progress !== undefined && (
                 <span className="text-xs text-muted-foreground">({task.progress}%)</span>
            )}
            {/* Add actions like edit/delete */}
        </div>
    );
};

