
// app/components/MilestoneTracker.tsx
"use client";
import { useState, useEffect } from 'react'; // Import React hooks
import { Progress } from "@/components/ui/progress";
import { db, auth } from '@/lib/firebase/config'; // Import db and auth
import { query, collection, orderBy, onSnapshot, Timestamp } from 'firebase/firestore'; // Import Firestore functions
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton for loading
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'; // Import Alert for errors
import { AlertCircle, CheckCircle, Calendar } from 'lucide-react'; // Import icons
import { useAuthContext } from '@/contexts/auth-context'; // Import auth context

// Define the Milestone interface based on Firestore structure
interface MilestoneData {
  id: string;
  name: string;
  dueDate: Timestamp | Date; // Allow both Firestore Timestamp and Date
  completed: boolean;
}

export function MilestoneTracker({ projectId }: { projectId: string }) {
    const { user } = useAuthContext(); // Get user context
    const [milestones, setMilestones] = useState<MilestoneData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user?.uid || !db || !projectId) {
            // Don't fetch if user, db, or projectId is unavailable
            setLoading(false);
             if (!projectId) setError("Project ID is missing.");
             else if (!user?.uid) setError("User not authenticated.");
             else if (!db) setError("Database not available.");
            setMilestones([]);
            return;
        }

        setLoading(true);
        setError(null);
        console.log(`MilestoneTracker: Setting up listener for project ${projectId}`);

        const milestonesQuery = query(
            collection(db, "projects", projectId, "milestones"),
            orderBy("dueDate") // Order milestones by their due date
        );

        const unsubscribe = onSnapshot(milestonesQuery, (snapshot) => {
            console.log(`MilestoneTracker: Received snapshot with ${snapshot.docs.length} milestones.`);
            const fetchedMilestones = snapshot.docs.map(doc => {
                const data = doc.data();
                // Helper to safely convert timestamp
                const convertTimestamp = (ts: any): Date => ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date());
                return {
                    id: doc.id,
                    name: data.name || 'Unnamed Milestone',
                    dueDate: convertTimestamp(data.dueDate),
                    completed: data.completed === true,
                } as MilestoneData;
            });
            setMilestones(fetchedMilestones);
            setLoading(false);
            setError(null); // Clear error on success
        }, (err) => {
            console.error("Error fetching milestones:", err);
            setError("Failed to load project milestones.");
            setLoading(false);
        });

        // Cleanup listener on unmount
        return () => {
            console.log("MilestoneTracker: Cleaning up listener.");
            unsubscribe();
        };

    }, [projectId, user?.uid]); // Rerun effect if projectId or user changes

    if (loading) {
        return (
            <div className="space-y-4 p-4 border rounded-lg">
                {[...Array(2)].map((_, i) => (
                    <div key={i} className="border p-4 rounded-lg">
                        <div className="flex justify-between mb-2">
                            <Skeleton className="h-5 w-1/2" />
                            <Skeleton className="h-5 w-1/4" />
                        </div>
                        <Skeleton className="h-4 w-full rounded-full" /> {/* Skeleton for Progress */}
                    </div>
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error Loading Milestones</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        );
    }

    if (milestones.length === 0) {
        return <p className="text-muted-foreground text-sm p-4 text-center">No milestones found for this project.</p>;
    }

    return (
        <div className="space-y-4">
            {milestones.map(milestone => (
                <div key={milestone.id} className={`border p-4 rounded-lg shadow-sm ${milestone.completed ? 'bg-green-50 border-green-200' : 'bg-card'}`}>
                <div className="flex justify-between items-center mb-2 flex-wrap gap-y-1">
                    <span className={`font-medium flex items-center ${milestone.completed ? 'text-green-800' : 'text-card-foreground'}`}>
                        {milestone.completed && <CheckCircle className="h-4 w-4 mr-1 text-green-600" />}
                        {milestone.name}
                    </span>
                    <span className={`text-xs flex items-center ${milestone.completed ? 'text-green-700' : 'text-muted-foreground'}`}>
                        <Calendar className="h-3 w-3 mr-1"/>
                        Due: {milestone.dueDate instanceof Date ? milestone.dueDate.toLocaleDateString() : 'Invalid Date'}
                    </span>
                </div>
                <Progress
                    value={milestone.completed ? 100 : 0}
                    className={`h-2 ${milestone.completed ? '[&>div]:bg-green-600' : ''}`}
                    aria-label={`Milestone ${milestone.name} progress`}
                />
                </div>
            ))}
        </div>
    );
}
