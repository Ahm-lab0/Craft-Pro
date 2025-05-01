'use client';

import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import VoiceLoggingToggle from '@/components/settings/VoiceLoggingToggle';
import NotificationSettings from '@/components/settings/NotificationSettings'; // Import the new component
import { useAuthContext } from "@/contexts/auth-context";
import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, BellRing, MicVocal } from "lucide-react"; // Added icons

export default function SettingsPage() {
    const { user } = useAuthContext();
    const [initialVoiceLoggingValue, setInitialVoiceLoggingValue] = useState<boolean>(false);
    const [loadingSettings, setLoadingSettings] = useState(true);

    useEffect(() => {
        const fetchSettings = async () => {
            if (!user?.uid || !db) {
                setLoadingSettings(false);
                return;
            }
            setLoadingSettings(true);
            try {
                // Adjust doc path if settings are nested, e.g., under 'preferences'
                 const settingsRef = doc(db, `users/${user.uid}/settings`);
                const docSnap = await getDoc(settingsRef);
                if (docSnap.exists()) {
                    setInitialVoiceLoggingValue(docSnap.data()?.voiceLoggingEnabled === true);
                    // Note: NotificationSettings handles its own loading/fetching via onSnapshot
                } else {
                    // Set default if settings doc doesn't exist
                    setInitialVoiceLoggingValue(false); // Default voice logging to disabled
                }
            } catch (error) {
                console.error("Error fetching initial settings:", error);
                // Handle error (e.g., show toast)
            } finally {
                setLoadingSettings(false);
            }
        };

        fetchSettings();
    }, [user?.uid]); // Rerun when user ID changes

    return (
        <DashboardLayout>
            <h1 className="text-3xl font-bold mb-6 text-primary flex items-center"><Settings className="mr-2 h-7 w-7"/> Settings</h1>

            <div className="space-y-8 max-w-2xl mx-auto">
                 {/* Voice Logging Card */}
                 <Card>
                     <CardHeader>
                        <CardTitle className="flex items-center"><MicVocal className="mr-2 h-5 w-5 text-primary"/> Voice Data Settings</CardTitle>
                        <CardDescription>Manage how your voice input data is used.</CardDescription>
                     </CardHeader>
                     <CardContent>
                        {loadingSettings ? (
                           <div className="flex items-center justify-between p-4 border rounded-lg">
                                <Skeleton className="h-5 w-3/5 rounded" />
                                <Skeleton className="h-6 w-11 rounded-full" />
                            </div>
                        ) : (
                            <VoiceLoggingToggle initialValue={initialVoiceLoggingValue} />
                        )}
                     </CardContent>
                 </Card>

                  {/* Notification Settings Card */}
                 <Card>
                     <CardHeader>
                        <CardTitle className="flex items-center"><BellRing className="mr-2 h-5 w-5 text-primary"/> Notification Settings</CardTitle>
                        <CardDescription>Control automated email notifications.</CardDescription>
                     </CardHeader>
                     <CardContent>
                        {/* NotificationSettings handles its own loading state internally */}
                         <NotificationSettings />
                     </CardContent>
                 </Card>

                 {/* Add other settings sections here as needed */}
            </div>
        </DashboardLayout>
    );
}
