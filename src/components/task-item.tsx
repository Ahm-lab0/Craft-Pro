// components/task-item.tsx
"use client";
import { Checkbox } from "@/components/ui/checkbox";
import { db } from "@/lib/firebase/config"; // Use client SDK instance
import { doc, updateDoc, Timestamp } from "firebase/firestore"; // Import Timestamp
import { toast } from 'sonner'; // Use sonner for feedback

// Define the expected structure for the task prop
interface Task {
    id: string;
    name: string;
    progress?: number;
    start?: Timestamp | Date; // Can be Timestamp or Date
    end?: Timestamp | Date;
}

export function TaskItem({ task, projectId }: { task: Task; projectId: string }) {
  const updateProgress = async (isChecked: boolean | 'indeterminate') => {
    if (!db) {
        toast.error("Database not available.");
        return;
    }
     if (typeof isChecked !== 'boolean') return; // Ignore indeterminate state for now

    const newProgress = isChecked ? 100 : 0;
    const taskRef = doc(db, `projects/${projectId}/tasks/${task.id}`);
    try {
      await updateDoc(taskRef, {
        progress: newProgress,
        updatedAt: Timestamp.now() // Use Firestore timestamp for server-side consistency
      });
       toast.success(`Task "${task.name}" marked as ${isChecked ? 'complete' : 'incomplete'}.`);
    } catch (error: any) {
       console.error("Error updating task progress:", error);
       toast.error(`Failed to update task: ${error.message}`);
    }
  };

  // Safely convert Timestamps or Dates to locale string
  const formatDate = (dateInput: Timestamp | Date | undefined): string => {
      if (!dateInput) return 'N/A';
      const date = dateInput instanceof Date ? dateInput : dateInput.toDate();
      return date.toLocaleDateString();
  }

  return (
    <div className="flex items-center gap-2 p-2 border rounded-md bg-card shadow-sm">
      <Checkbox
        id={`task-${task.id}`} // Add unique id for label association
        checked={task.progress === 100}
        onCheckedChange={updateProgress}
        aria-labelledby={`task-label-${task.id}`} // Associate with label for accessibility
      />
      <label
        id={`task-label-${task.id}`}
        htmlFor={`task-${task.id}`}
        className={`flex-1 cursor-pointer ${task.progress === 100 ? 'line-through text-muted-foreground' : ''}`}
      >
          {task.name || 'Unnamed Task'}
      </label>
      <span className="text-xs text-muted-foreground whitespace-nowrap">
        {formatDate(task.start)} - {formatDate(task.end)}
      </span>
    </div>
  );
}
