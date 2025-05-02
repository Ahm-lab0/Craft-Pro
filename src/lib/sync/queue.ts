// lib/sync/queue.ts
// Basic offline task queue implementation using localStorage

const QUEUE_KEY = 'offlineSyncQueue';
const MAX_QUEUE_SIZE = 100; // Limit queue size to prevent excessive localStorage usage
const MAX_RETRIES = 3; // Maximum number of retries for a task

interface QueuedTask {
  id: string; // Unique ID for the task
  timestamp: number; // When the task was enqueued
  payload: any; // The actual data/action to sync
  retries: number; // Number of times this task has been attempted
  // Add other metadata if needed (e.g., type: 'addEstimate', 'updateStatus')
  taskType: string;
}

/**
 * Retrieves the current sync queue from localStorage.
 * @returns {QueuedTask[]} An array of tasks or an empty array if none found or error occurs.
 */
function getQueue(): QueuedTask[] {
  // Ensure this only runs client-side
  if (typeof window === 'undefined') return [];
  try {
    const queueJson = localStorage.getItem(QUEUE_KEY);
    return queueJson ? JSON.parse(queueJson) : [];
  } catch (error) {
    console.error('Error reading sync queue from localStorage:', error);
    // Optionally clear corrupted queue data
    // localStorage.removeItem(QUEUE_KEY);
    return [];
  }
}

/**
 * Gets the current number of tasks in the queue.
 * @returns {number} The number of tasks in the queue.
 */
export function getQueueCount(): number {
    // Ensure this only runs client-side
   if (typeof window === 'undefined') return 0;
   return getQueue().length;
}


/**
 * Saves the sync queue to localStorage.
 * @param queue The array of tasks to save.
 */
function saveQueue(queue: QueuedTask[]): void {
   // Ensure this only runs client-side
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch (error) {
    console.error('Error saving sync queue to localStorage:', error);
    // Handle potential storage quota exceeded errors
  }
}

/**
 * Adds a new task to the offline sync queue.
 *
 * @param taskType A string identifying the type of task (e.g., 'create_estimate', 'update_client').
 * @param payload The data associated with the task.
 * @returns {boolean} True if the task was successfully enqueued, false otherwise.
 */
export function enqueueSyncTask(taskType: string, payload: any): boolean {
   // Ensure this only runs client-side
  if (typeof window === 'undefined') {
      console.warn("Cannot enqueue task: Not running in a browser environment.");
      return false;
  }
  const queue = getQueue();

  if (queue.length >= MAX_QUEUE_SIZE) {
    console.warn('Sync queue is full. Cannot add new task.');
    // Optionally implement a strategy to handle full queue (e.g., discard oldest, notify user)
    return false;
  }

  const newTask: QueuedTask = {
    id: `task_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`, // Simple unique ID
    timestamp: Date.now(),
    taskType,
    payload,
    retries: 0,
  };

  queue.push(newTask);
  saveQueue(queue);
  console.log(`Task enqueued: ${taskType} (ID: ${newTask.id})`);

  // Optional: Trigger an immediate sync attempt if online
  // if (navigator.onLine) {
  //   triggerSyncProcess();
  // }

  return true;
}

/**
 * Processes the sync queue, attempting to sync each task.
 * This should be called periodically or when network status changes to online.
 *
 * @param syncFn A function that takes a QueuedTask payload and taskType, performs the actual sync operation (e.g., writes to Firestore), and returns a Promise<boolean> indicating success or failure.
 * @returns {Promise<void>} A promise that resolves when the queue processing attempt is complete.
 */
export async function processSyncQueue(
   syncFn: (taskType: string, payload: any) => Promise<boolean>
): Promise<void> {
  // Ensure this only runs client-side
  if (typeof window === 'undefined') return;

  const queue = getQueue();
  if (queue.length === 0) {
    console.log('Sync queue is empty.');
    return;
  }

  console.log(`Processing sync queue with ${queue.length} tasks...`);
  const remainingTasks: QueuedTask[] = [];
  let tasksProcessed = 0;
  let tasksFailed = 0;

  // Process tasks one by one (or in parallel with limitations)
  for (const task of queue) {
    if (task.retries >= MAX_RETRIES) {
      console.warn(`Task ${task.id} (${task.taskType}) exceeded max retries. Discarding.`);
      tasksFailed++; // Count as failed if max retries reached
      continue; // Skip this task
    }

    try {
      console.log(`Attempting to sync task ${task.id} (${task.taskType}), retry ${task.retries + 1}...`);
      const success = await syncFn(task.taskType, task.payload);

      if (success) {
        console.log(`Task ${task.id} synced successfully.`);
        tasksProcessed++;
        // Task succeeded, do not add it to remainingTasks
      } else {
        console.warn(`Sync function reported failure for task ${task.id}. Retrying later.`);
        task.retries += 1;
        remainingTasks.push(task); // Keep task in queue for retry
        tasksFailed++;
      }
    } catch (error) {
      console.error(`Error syncing task ${task.id} (${task.taskType}):`, error);
      task.retries += 1;
      remainingTasks.push(task); // Keep task in queue for retry on exception
      tasksFailed++;
    }
  }

  saveQueue(remainingTasks); // Save the updated queue (only failed/retryable tasks remain)
  console.log(`Queue processing attempt complete. Processed: ${tasksProcessed}, Failed/Retrying: ${tasksFailed}. Remaining tasks: ${remainingTasks.length}`);

  // Optional: Schedule next retry attempt if there are remaining tasks
  // if (remainingTasks.length > 0) {
  //   setTimeout(() => processSyncQueue(syncFn), 30000); // Retry in 30 seconds
  // }
}

/**
 * Clears the entire sync queue. Use with caution.
 */
export function clearSyncQueue(): void {
   // Ensure this only runs client-side
  if (typeof window === 'undefined') return;
  localStorage.removeItem(QUEUE_KEY);
  console.log('Offline sync queue cleared.');
}


// --- Example Sync Function (to be passed to processSyncQueue) ---
/*
import { db } from '@/lib/firebase/config'; // Assuming Firebase config is setup
import { collection, addDoc } from 'firebase/firestore';

async function handleSyncTask(taskType: string, payload: any): Promise<boolean> {
  if (!db) {
     console.error("Firestore (db) is not available for sync.");
     return false; // Cannot sync without DB
  }
  if (!auth?.currentUser) {
      console.error("User not authenticated for sync.");
      return false;
  }

  const userId = auth.currentUser.uid;

  try {
    switch (taskType) {
      case 'create_estimate':
        // Assuming payload is the estimate data
        const estimatesCol = collection(db, 'users', userId, 'estimates');
        await addDoc(estimatesCol, { ...payload, createdAt: new Date() }); // Add timestamp
        console.log("Synced 'create_estimate' task.");
        return true; // Indicate success

      case 'update_client_status':
        // Assuming payload has { clientId: '...', status: '...' }
        // const clientRef = doc(db, 'users', userId, 'clients', payload.clientId);
        // await updateDoc(clientRef, { status: payload.status });
        console.log("Synced 'update_client_status' task (placeholder).");
        return true; // Indicate success

      default:
        console.warn(`Unknown task type: ${taskType}`);
        return false; // Indicate failure for unknown types
    }
  } catch (error) {
    console.error(`Error handling sync task type ${taskType}:`, error);
    return false; // Indicate failure on error
  }
}


// --- Triggering the sync process ---
// // Somewhere in your app, e.g., in a layout effect or network status listener:
// import { processSyncQueue } from './queue';
// import { handleSyncTask } from './syncHandler'; // Import your actual sync function

// useEffect(() => {
//   const handleOnline = () => {
//     console.log('App back online, attempting to process sync queue.');
//     processSyncQueue(handleSyncTask);
//   };

//   window.addEventListener('online', handleOnline);

//   // Initial check when app loads
//   if (navigator.onLine) {
//      processSyncQueue(handleSyncTask);
//   }

//   return () => {
//     window.removeEventListener('online', handleOnline);
//   };
// }, []);

*/

// --- Considerations ---
// 1. Robustness: This is a basic implementation. Real-world scenarios might need:
//    - More sophisticated retry logic (exponential backoff).
//    - Handling for specific error types (e.g., permission errors vs. network errors).
//    - Conflict resolution if data is modified both offline and online.
//    - Better unique ID generation.
//    - UI feedback to the user about sync status and failures.
// 2. Storage Limits: localStorage has size limits (usually 5-10MB). Avoid storing very large payloads.
// 3. Alternatives: For more complex offline needs, consider libraries like PouchDB, RxDB, or platform-specific native storage. Firebase Firestore's built-in offline persistence handles much of this automatically for reads/writes, but this queue is useful for *actions* that need to happen reliably when back online.
