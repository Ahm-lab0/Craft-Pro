
// src/hooks/useSyncStatus.ts
'use client';

import { useEffect, useState } from 'react';
// Import the queue processing function and a sync handler
import { processSyncQueue } from '@/lib/sync/queue';
import { handleSyncTask } from '@/lib/sync/syncHandler'; // Import your actual sync function

/**
 * Hook to provide an indication of the application's sync status.
 * Relies on online status and triggers the sync queue when coming online.
 */
export function useSyncStatus() {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [pendingWritesCount, setPendingWritesCount] = useState(0); // Placeholder count
  const [isSyncing, setIsSyncing] = useState(false); // General syncing indicator

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleOnline = async () => {
      console.log("useSyncStatus: Network status changed to Online.");
      setIsOnline(true);
      setIsSyncing(true); // Indicate sync is starting
      try {
        // Trigger the sync process when going online
        await processSyncQueue(handleSyncTask); // Pass the actual sync handler
        console.log("useSyncStatus: Sync queue processing triggered.");
      } catch (error) {
        console.error("useSyncStatus: Error processing sync queue:", error);
      } finally {
        setIsSyncing(false); // Indicate sync attempt finished
      }
    };

    const handleOffline = () => {
      console.log("useSyncStatus: Network status changed to Offline.");
      setIsOnline(false);
      setIsSyncing(false); // Cannot sync offline
    };

    setIsOnline(navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial sync attempt on load if online
    if (navigator.onLine) {
      handleOnline(); // Call the online handler which includes sync attempt
    }

    // TODO: Implement logic to monitor custom sync queue length (e.g., from src/lib/sync/queue.ts)
    //       and update pendingWritesCount based on queue.length. Requires getQueue function to be exported or state management.

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []); // Empty dependency array

  // Return status based on online state and placeholder counts
  return {
    isOnline,
    isSyncing,
    pendingWrites: pendingWritesCount, // Placeholder count (needs implementation)
    status: isOnline ? (isSyncing ? 'syncing' : 'online') : 'offline',
  };
}
