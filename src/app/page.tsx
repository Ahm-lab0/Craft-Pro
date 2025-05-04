
'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthContext } from '@/contexts/auth-context';
import { Loader2 } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'; // Keep layout for structure consistency

// Default export for the home page component
export default function HomePage() {
  const { user, loading: loadingAuth, emailVerified } = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    // Wait until authentication status is resolved
    if (!loadingAuth) {
      if (user && emailVerified) {
        // If user is logged in and verified, redirect to the main dashboard/estimates page
        console.log("HomePage: User logged in and verified, redirecting to /estimates");
        router.replace('/estimates'); // Use replace to avoid adding login to history
      } else if (!user) {
         // If no user, the middleware or layout should handle redirecting to login.
         // This component doesn't need to explicitly redirect to login again.
         // If middleware isn't catching the root path, uncomment the line below:
         // router.replace('/login');
         console.log("HomePage: No user found, relying on middleware/layout to redirect to login.");
      } else if (user && !emailVerified) {
          // If user is logged in but not verified, the layout handles showing the verification prompt.
          // No redirect needed from here.
          console.log("HomePage: User logged in but email not verified. Layout will handle prompt.");
      }
    }
  }, [user, loadingAuth, emailVerified, router]);

  // Display a loading indicator while checking auth status or redirecting
  // Render within DashboardLayout to maintain structure if needed,
  // although redirection might happen before layout fully renders.
  return (
     <DashboardLayout>
         <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
             <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
             <p className="text-muted-foreground">Loading your workspace...</p>
         </div>
    </DashboardLayout>
  );
}

// Remove the specific AI/form related code as the primary purpose is now redirection/loading.
// const ImageSubmitButton = ...
// const imageInitialState = ...
// const [imageState, imageFormAction] = useActionState(...)
// const [voiceItems, setVoiceItems] = ... etc.
// The form and results display logic is removed.

