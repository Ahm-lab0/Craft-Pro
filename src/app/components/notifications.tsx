// src/app/components/notifications.tsx
"use client";
import { Badge } from "@/components/ui/badge";
import { useFirestoreCollectionData } from "reactfire"; // Use reactfire hook
import { db, auth } from "@/lib/firebase/config"; // Import client SDK instances
import { query, collection, where, orderBy, limit, Timestamp } from "firebase/firestore"; // Import v9+ functions
import { useState, useEffect } from 'react';
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Bell } from "lucide-react"; // Import Bell icon

// Define the Notification interface
interface Notification {
  id?: string; // ID added by idField
  userId: string;
  type: 'reminder' | 'alert' | 'system';
  title: string;
  body: string;
  read: boolean;
  link?: string;
  createdAt: Timestamp; // Firestore timestamp
  scheduledAt?: Timestamp;
}

export function NotificationCenter() {
  const [userId, setUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Get current user ID safely
  useEffect(() => {
    const unsubscribeAuth = auth?.onAuthStateChanged(user => {
      const currentUid = user?.uid || null;
      setUserId(currentUid);
      setLoading(false); // Initial auth state determined
      if (!currentUid) {
          setError("User not authenticated.");
      } else {
          setError(null); // Clear error if user logs in
      }
    });
    return () => unsubscribeAuth?.();
  }, []);

  // Prepare the query, but only run it if userId is available
  const notificationsQuery = userId ? query(
    collection(db, "notifications"), // Assuming root collection for simplicity
    where("userId", "==", userId), // Filter by user ID
    orderBy("createdAt", "desc"),
    limit(20)
  ) : null; // Set query to null if no user ID

  // Use the hook conditionally based on notificationsQuery
  const { status, data: notifications } = useFirestoreCollectionData<Notification>(
    notificationsQuery!, // Use non-null assertion as it's checked before rendering
    {
      idField: "id", // Automatically adds the document ID to the data object
      suspense: false // Don't use suspense for initial load handling here
    }
  );

  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  // Handle hook loading and error states
  if (loading || status === 'loading') {
    return (
         <div className="border rounded-lg p-4 space-y-2 max-w-sm animate-pulse">
             <div className="flex items-center gap-2">
                 <Skeleton className="h-5 w-24 rounded" />
                 <Skeleton className="h-5 w-5 rounded-full" />
             </div>
             <Skeleton className="h-12 w-full rounded" />
             <Skeleton className="h-12 w-full rounded" />
         </div>
     );
  }

  if (error || status === 'error') {
      return (
          <Alert variant="destructive" className="max-w-sm">
             <AlertCircle className="h-4 w-4"/>
             <AlertTitle>Error</AlertTitle>
             <AlertDescription>{error || "Failed to load notifications."}</AlertDescription>
          </Alert>
       );
  }


  return (
    <div className="border rounded-lg p-4 space-y-2 max-w-sm shadow-sm bg-card text-card-foreground">
      <div className="flex items-center gap-2 border-b pb-2 mb-2">
         <Bell className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-base">Notifications</h3>
        {unreadCount > 0 && (
            <Badge variant="destructive" className="ml-auto">{unreadCount}</Badge>
        )}
      </div>

      {notifications && notifications.length > 0 ? (
          <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
            {notifications.map(notification => (
                <div key={notification.id} className={`p-2 rounded-md border-l-4 ${notification.read ? 'border-transparent text-muted-foreground' : 'border-primary bg-muted/50'}`}>
                <div className="flex justify-between items-center">
                    <p className={`font-medium text-sm ${notification.read ? '' : 'text-foreground'}`}>{notification.title}</p>
                    {!notification.read && <span className="h-2 w-2 bg-primary rounded-full flex-shrink-0 ml-2" aria-label="Unread" />}
                </div>
                <p className="text-xs mt-1">{notification.body}</p>
                 {/* Optional: Add link or action button */}
                 {/* {notification.link && <a href={notification.link}>...</a>} */}
                 {/* Optional: Add mark as read button */}
                </div>
            ))}
          </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4">No notifications yet.</p>
      )}
    </div>
  );
}

// TODO: Implement 'mark as read' functionality when a notification is clicked or viewed.
// TODO: Consider how/where this component will be triggered (e.g., in a popover from a header icon).