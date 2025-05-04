'use client'; // Required for useState, useEffect, event handlers

import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { EmailChangeForm } from "@/components/settings/EditEmail";
import VoiceLoggingToggle from '@/components/settings/VoiceLoggingToggle';
import NotificationSettings from '@/components/settings/NotificationSettings'; // Import the new component
import { PaymentOnboarding } from "@/components/PaymentOnboarding"; // Import Stripe onboarding
import { StripeDashboardLink } from "@/components/StripeDashboardLink"; // Import Stripe dashboard link

import { StripeStatusBadge } from "@/components/StripeStatusBadge"; // Import the status badge
import { useAuthContext } from "@/contexts/auth-context";
import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, BellRing, MicVocal, CreditCard, FileText, Mail } from "lucide-react"; // Added CreditCard and FileText icons
import Link from 'next/link'; // Import Link

export default function SettingsPage() {
    const { user } = useAuthContext();
    const [initialVoiceLoggingValue, setInitialVoiceLoggingValue] = useState<boolean>(false);
    const [loadingSettings, setLoadingSettings] = useState(true);
    const [stripeAccountId, setStripeAccountId] = useState<string | null>(null); // State for Stripe Account ID

    useEffect(() => {
        const fetchSettings = async () => {
            if (!user?.uid || !db) {
                setLoadingSettings(false);
                return;
            }
            setLoadingSettings(true);
            try {
                // Fetch general settings
                const settingsRef = doc(db, `users/${user.uid}/settings`);
                const settingsSnap = await getDoc(settingsRef);
                if (settingsSnap.exists()) {
                    setInitialVoiceLoggingValue(settingsSnap.data()?.voiceLoggingEnabled === true);
                } else {
                    setInitialVoiceLoggingValue(false);
                }

                // Fetch user document for Stripe Account ID
                const userRef = doc(db, `users/${user.uid}`);
                const userSnap = await getDoc(userRef);
                if (userSnap.exists()) {
                   setStripeAccountId(userSnap.data()?.stripeAccountId || null);
                } else {
                    setStripeAccountId(null);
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
            <div className="max-w-2xl mx-auto p-6">
                <h1 className="text-2xl font-bold mb-6 flex items-center text-primary"><Settings className="mr-2 h-6 w-6"/> Settings</h1>

                 {/* Stripe Connect Card */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="flex items-center"><CreditCard className="mr-2 h-5 w-5 text-primary"/> Payment Settings (Stripe)</CardTitle>
                        <CardDescription>Manage your connected Stripe account for receiving payments.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        {loadingSettings ? (
                             <Skeleton className="h-10 w-48 rounded" />
                        ) : user?.uid ? (
                             <>
                                <StripeStatusBadge userId={user.uid} />
                                <div className="flex gap-2">
                                    {stripeAccountId ? (
                                        <StripeDashboardLink />
                                    ) : (
                                        <PaymentOnboarding />
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Connect your Stripe account to enable direct payments for accepted estimates in the future.
                                </p>
                             </>
                         ) : (
                            <p className="text-sm text-muted-foreground">Login required to manage payment settings.</p>
                         )}
                    </CardContent>
                </Card>

                {/* Edit Email Card */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <Mail className="mr-2 h-5 w-5 text-primary" /> Email Address
                        </CardTitle>
                        <CardDescription>
                            Manage your email address.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        {loadingSettings || !user ? (
                            <p className="text-sm text-muted-foreground">Loading...</p>
                        ) : (
                           <EmailChangeForm />
                        )}
                    </CardContent>
                </Card>
                {/* Voice Logging Card */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="flex items-center"><MicVocal className="mr-2 h-5 w-5 text-primary"/> Voice Data</CardTitle>
                        <CardDescription>Manage how your voice input data is used.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        {loadingSettings ? (
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                                <Skeleton className="h-5 w-3/5 rounded" />
                                <Skeleton className="h-6 w-11 rounded-full" />
                            </div>
                        ) : user?.uid ? ( // Only show toggle if user is available
                            <VoiceLoggingToggle initialValue={initialVoiceLoggingValue} />
                        ) : (
                           <p className="text-sm text-muted-foreground">Login required to manage voice settings.</p>
                        )}
                    </CardContent>
                </Card>

                 {/* Notification Settings Card */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="flex items-center"><BellRing className="mr-2 h-5 w-5 text-primary"/> Notifications</CardTitle>
                        <CardDescription>Control automated email notifications.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                         {user?.uid ? ( // Only show settings if user is available
                            <NotificationSettings />
                         ) : (
                             <p className="text-sm text-muted-foreground">Login required to manage notification settings.</p>
                         )}
                    </CardContent>
                </Card>

                 {/* Legal & Terms Card */}
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center"><FileText className="mr-2 h-5 w-5 text-primary"/> Legal</CardTitle>
                        <CardDescription>View our terms and policies.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 space-y-2">
                        <Link href="/terms-of-service" className="text-primary hover:underline block">
                            Terms of Use
                        </Link>
                         <Link href="/privacy-policy" className="text-primary hover:underline block">
                            Privacy Policy
                        </Link>
                    </CardContent>
                 </Card>

                {/* Add other settings sections/cards here as needed */}
            </div>
        </DashboardLayout>
    );
}