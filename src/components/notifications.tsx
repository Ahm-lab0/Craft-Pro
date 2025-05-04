// src/components/notifications.tsx
"use client";
import { Badge } from "@/components/ui/badge";
// Remove reactfire import
// import { useFirestoreCollectionData } from "reactfire";
import { db, auth } from "@/lib/firebase/config"; // Import client SDK instances
import { query, collection, where, orderBy, limit, Timestamp, onSnapshot, DocumentData } from "firebase/firestore"; // Import v9+ functions including onSnapshot
import { useState, useEffect } from 'react';
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Bell } from "lucide-react"; // Import Bell icon
import { useAuthContext } from '@/contexts/auth-context'; // Import auth context

// Define the Notification interface
interface Notification {
  id: string; // ID added by idField or manually
  userId: string;
  type: 'reminder' | 'alert' | 'system';
  title: string;
  body: string;
  read: boolean;
  link?: string; // Optional deep link
  createdAt: Timestamp | Date; // Allow Date for compatibility
  scheduledAt?: Timestamp | Date;
}

export function NotificationCenter() {
  // Use context hook for user and loading state
  const { user, loading: authLoading } = useAuthContext();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true); // Separate loading state for notifications
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Ensure user is loaded, authenticated, and db is available
    if (authLoading || !user?.uid || !db) {
       // If auth is still loading, wait. If no user or db, set appropriate state.
      if (!authLoading) {
          setError(user?.uid ? "Database not available." : "User not authenticated.");
          setLoading(false);
          setNotifications([]); // Clear notifications if no user/db
      }
      return; // Exit effect if prerequisites not met
    }

    setLoading(true); // Start loading notifications
    setError(null);

    console.log(`NotificationCenter: Setting up listener for user ${user.uid}`);
    // Prepare the query
    const notificationsQuery = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(20)
    );

    // Set up the real-time listener
    const unsubscribe = onSnapshot(notificationsQuery, (querySnapshot) => {
      console.log(`NotificationCenter: Received snapshot with ${querySnapshot.docs.length} notifications.`);
       // Helper to convert Firestore Timestamps to Date objects
       const convertTimestamp = (ts: any): Date => ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date());

      const fetchedNotifications = querySnapshot.docs.map(doc => {
         const data = doc.data() as DocumentData; // Cast to basic DocumentData
         return {
           id: doc.id,
           userId: data.userId,
           type: data.type,
           title: data.title,
           body: data.body,
           read: data.read === true, // Ensure boolean
           link: data.link,
           createdAt: convertTimestamp(data.createdAt), // Convert
           scheduledAt: data.scheduledAt ? convertTimestamp(data.scheduledAt) : undefined, // Convert optional
         } as Notification; // Assert the final type
      });

      setNotifications(fetchedNotifications);
      setError(null); // Clear error on success
      setLoading(false); // Notifications loaded
    }, (err) => {
      console.error("Error fetching notifications:", err);
      setError("Failed to load notifications.");
      setNotifications([]); // Clear notifications on error
      setLoading(false);
    });

    // Cleanup listener on component unmount or when user changes
    return () => {
        console.log("NotificationCenter: Cleaning up listener.");
        unsubscribe();
    };

  }, [user, authLoading]); // Rerun when user or authLoading state changes

  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  // Combine loading states: Auth loading first, then notification loading
  const isLoading = authLoading || loading;

  // Handle hook loading and error states
  if (isLoading) {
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

  if (error) {
      return (
          <Alert variant="destructive" className="max-w-sm">
             <AlertCircle className="h-4 w-4"/>
             <AlertTitle>Error</AlertTitle>
             <AlertDescription>{error}</AlertDescription>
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

    
