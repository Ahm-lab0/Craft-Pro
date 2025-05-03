'use client';
import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase/config'; // Import db instance
import { useAuthContext } from '@/contexts/auth-context';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { doc, onSnapshot, setDoc } from 'firebase/firestore'; // Import Firestore functions
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton

export default function NotificationSettings() {
  const { user } = useAuthContext();
  const [autoReminders, setAutoReminders] = useState(true); // Default to enabled conceptually
  const [monthlyReports, setMonthlyReports] = useState(true); // Default to enabled conceptually
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid || !db) {
        setLoading(false); // Stop loading if no user or db
        return;
    }

    const settingsRef = doc(db, `users/${user.uid}/settings`);
    // Use 'preferences' sub-document if that's the structure, otherwise adjust path
    // const settingsRef = doc(db, `users/${user.uid}/settings`, 'preferences');

    setLoading(true); // Set loading true before snapshot listener attaches
    const unsubscribe = onSnapshot(settingsRef, (docSnap) => {
      if (docSnap.exists()) {
            const data = docSnap.data();
            // !! converts truthy/falsy to boolean, default to false if undefined
            // We store 'optOut', so the UI switch should be the opposite
            setAutoReminders(!data?.autoRemindersOptOut);
            setMonthlyReports(!data?.monthlyReportsOptOut);
      } else {
          // If settings document doesn't exist, assume defaults (opt-in)
          setAutoReminders(true);
          setMonthlyReports(true);
          console.log("User settings document does not exist, using defaults.");
      }
      setLoading(false);
    }, (error) => {
        console.error("Error fetching user settings:", error);
        toast.error("Failed to load notification settings.");
        setLoading(false); // Ensure loading stops on error
    });

    return () => unsubscribe(); // Cleanup listener on unmount
  }, [user?.uid]); // Rerun when user ID changes

  const updateSetting = async (key: 'autoRemindersOptOut' | 'monthlyReportsOptOut', uiValue: boolean) => {
     if (!user?.uid || !db) {
        toast.error('Cannot update settings: User or database unavailable.');
        return;
     }
    const optOutValue = !uiValue; // We store the opt-out value in Firestore
    try {
      // Use specific doc path
      const settingsRef = doc(db, `users/${user.uid}/settings`);
      // Use setDoc with merge:true to create/update the document
      await setDoc(settingsRef, {
        [key]: optOutValue,
      }, { merge: true });
      toast.success('Settings updated successfully');
    } catch (err) {
      console.error("Error updating setting:", err);
      toast.error('Failed to update settings. Please try again.');
      // Revert UI state on failure - this requires accessing the previous state correctly
      // For simplicity, we'll refetch or rely on the snapshot listener to correct it,
      // but a more robust implementation might store previous state.
       if (key === 'autoRemindersOptOut') setAutoReminders(uiValue); // Revert optimistic update
       if (key === 'monthlyReportsOptOut') setMonthlyReports(uiValue); // Revert optimistic update
    }
  };

  // Display loading state
  if (loading) {
     return (
         <div className="space-y-4 p-4 border rounded-lg">
            <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-3/5 rounded" />
                <Skeleton className="h-6 w-11 rounded-full" />
            </div>
             <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-4/5 rounded" />
                <Skeleton className="h-6 w-11 rounded-full" />
            </div>
         </div>
     );
  }

  // Display settings once loaded
  return (
    <div className="space-y-4 p-4 border rounded-lg shadow-sm bg-card">
      <h3 className="text-lg font-semibold mb-3 text-card-foreground">Notification Preferences</h3>
      <div className="flex items-center justify-between">
        <div>
            <p className="font-medium text-card-foreground">Auto-Follow-Up Reminders</p>
            <p className="text-sm text-muted-foreground">Receive email reminders for estimates pending client action after 3 days.</p>
        </div>
        <Switch
            checked={autoReminders}
            onCheckedChange={(val) => {
              setAutoReminders(val); // Optimistic UI update
              updateSetting('autoRemindersOptOut', val);
            }}
            disabled={!user} // Disable if user is not available
            aria-label="Toggle automatic follow-up reminders"
        />
      </div>
      <div className="flex items-center justify-between">
         <div>
            <p className="font-medium text-card-foreground">Monthly Performance Reports</p>
            <p className="text-sm text-muted-foreground">Automatically generate and receive monthly reports summarizing job performance.</p>
        </div>
        <Switch
            checked={monthlyReports}
            onCheckedChange={(val) => {
              setMonthlyReports(val); // Optimistic UI update
              updateSetting('monthlyReportsOptOut', val);
            }}
             disabled={!user} // Disable if user is not available
             aria-label="Toggle monthly performance reports"
         />
      </div>
    </div>
  );
}
'use client';
import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase/config'; // Import db instance
import { useAuthContext } from '@/contexts/auth-context';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { doc, onSnapshot, setDoc } from 'firebase/firestore'; // Import Firestore functions
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton

export default function NotificationSettings() {
  const { user } = useAuthContext();
  const [autoReminders, setAutoReminders] = useState(true); // Default to enabled conceptually
  const [monthlyReports, setMonthlyReports] = useState(true); // Default to enabled conceptually
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid || !db) {
        setLoading(false); // Stop loading if no user or db
        return;
    }

    const settingsRef = doc(db, `users/${user.uid}/settings`);
    // Use 'preferences' sub-document if that's the structure, otherwise adjust path
    // const settingsRef = doc(db, `users/${user.uid}/settings`, 'preferences');

    setLoading(true); // Set loading true before snapshot listener attaches
    const unsubscribe = onSnapshot(settingsRef, (docSnap) => {
      if (docSnap.exists()) {
            const data = docSnap.data();
            // !! converts truthy/falsy to boolean, default to false if undefined
            // We store 'optOut', so the UI switch should be the opposite
            setAutoReminders(!data?.autoRemindersOptOut);
            setMonthlyReports(!data?.monthlyReportsOptOut);
      } else {
          // If settings document doesn't exist, assume defaults (opt-in)
          setAutoReminders(true);
          setMonthlyReports(true);
          console.log("User settings document does not exist, using defaults.");
      }
      setLoading(false);
    }, (error) => {
        console.error("Error fetching user settings:", error);
        toast.error("Failed to load notification settings.");
        setLoading(false); // Ensure loading stops on error
    });

    return () => unsubscribe(); // Cleanup listener on unmount
  }, [user?.uid]); // Rerun when user ID changes

  const updateSetting = async (key: 'autoRemindersOptOut' | 'monthlyReportsOptOut', uiValue: boolean) => {
     if (!user?.uid || !db) {
        toast.error('Cannot update settings: User or database unavailable.');
        return;
     }
    const optOutValue = !uiValue; // We store the opt-out value in Firestore
    try {
      // Use specific doc path
      const settingsRef = doc(db, `users/${user.uid}/settings`);
      // Use setDoc with merge:true to create/update the document
      await setDoc(settingsRef, {
        [key]: optOutValue,
      }, { merge: true });
      toast.success('Settings updated successfully');
    } catch (err) {
      console.error("Error updating setting:", err);
      toast.error('Failed to update settings. Please try again.');
      // Revert UI state on failure - this requires accessing the previous state correctly
      // For simplicity, we'll refetch or rely on the snapshot listener to correct it,
      // but a more robust implementation might store previous state.
       if (key === 'autoRemindersOptOut') setAutoReminders(uiValue); // Revert optimistic update
       if (key === 'monthlyReportsOptOut') setMonthlyReports(uiValue); // Revert optimistic update
    }
  };

  // Display loading state
  if (loading) {
     return (
         <div className="space-y-4 p-4 border rounded-lg">
            <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-3/5 rounded" />
                <Skeleton className="h-6 w-11 rounded-full" />
            </div>
             <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-4/5 rounded" />
                <Skeleton className="h-6 w-11 rounded-full" />
            </div>
         </div>
     );
  }

  // Display settings once loaded
  return (
    <div className="space-y-4 p-4 border rounded-lg shadow-sm bg-card">
      <h3 className="text-lg font-semibold mb-3 text-card-foreground">Notification Preferences</h3>
      <div className="flex items-center justify-between">
        <div>
            <p className="font-medium text-card-foreground">Auto-Follow-Up Reminders</p>
            <p className="text-sm text-muted-foreground">Receive email reminders for estimates pending client action after 3 days.</p>
        </div>
        <Switch
            checked={autoReminders}
            onCheckedChange={(val) => {
              setAutoReminders(val); // Optimistic UI update
              updateSetting('autoRemindersOptOut', val);
            }}
            disabled={!user} // Disable if user is not available
            aria-label="Toggle automatic follow-up reminders"
        />
      </div>
      <div className="flex items-center justify-between">
         <div>
            <p className="font-medium text-card-foreground">Monthly Performance Reports</p>
            <p className="text-sm text-muted-foreground">Automatically generate and receive monthly reports summarizing job performance.</p>
        </div>
        <Switch
            checked={monthlyReports}
            onCheckedChange={(val) => {
              setMonthlyReports(val); // Optimistic UI update
              updateSetting('monthlyReportsOptOut', val);
            }}
             disabled={!user} // Disable if user is not available
             aria-label="Toggle monthly performance reports"
         />
      </div>
    </div>
  );
}