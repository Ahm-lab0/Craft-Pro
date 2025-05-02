
"use client";

// Import necessary types from Firebase
import type { User } from 'firebase/auth';
import type { DocumentData, DocumentSnapshot } from 'firebase/firestore'; // Import Firestore types
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore'; // Import doc and onSnapshot
// Ensure standard React import for createContext
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth'; // Import useAuth hook (adjust path if needed)
import { auth, db } from '@/lib/firebase/config'; // Import db instance
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton for loading state
import { Loader2 } from 'lucide-react'; // Import Loader2 for a better loading indicator


// Define a structure for user profile data stored in Firestore
interface UserProfile extends DocumentData {
    stripeAccountId?: string;
    stripeStatus?: string; // Add other relevant fields like stripeStatus
    // Add other profile fields as needed (e.g., name, plan)
}

// Extend AuthState to include user profile data
export interface AuthState {
  user: User | null;
  loading: boolean;
  emailVerified: boolean | null;
  // Add stripeAccountId and potentially other profile info
  stripeAccountId?: string | null;
  stripeStatus?: string | null; // Add stripeStatus
  loadingProfile: boolean; // Separate loading state for profile data
}

// Define the context with createContext directly from the React import
const AuthContext = createContext<AuthState | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Use the useAuth hook for initial user state and loading
  const { user: authUser, loading: loadingAuth } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState<boolean>(true); // Start loading profile

  // Effect to fetch/listen to user profile data from Firestore when user is authenticated
  useEffect(() => {
    let unsubscribe: (() => void) | undefined; // Firestore listener unsubscribe function

    if (authUser?.uid && db) {
      setLoadingProfile(true); // Start loading profile when user ID is available
      const userProfileRef = doc(db, 'users', authUser.uid);

      unsubscribe = onSnapshot(userProfileRef,
        (docSnap: DocumentSnapshot<UserProfile>) => {
          if (docSnap.exists()) {
            const profileData = docSnap.data();
            setProfile(profileData);
            console.log("User profile data loaded:", profileData);
          } else {
            setProfile(null); // User profile document doesn't exist
            console.log("User profile document not found.");
          }
          setLoadingProfile(false); // Profile loading finished
        },
        (error) => {
          console.error("Error fetching user profile:", error);
          setProfile(null);
          setLoadingProfile(false); // Stop loading on error
          // Optionally show a toast or error message
        }
      );
    } else {
      setProfile(null); // Clear profile if user logs out
      setLoadingProfile(false); // No profile to load if no user
    }

    // Cleanup function to unsubscribe from Firestore listener
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [authUser?.uid]); // Rerun effect when user ID changes

  // Combine loading states: Initial auth must finish, then profile loading matters
  const combinedLoading = loadingAuth || loadingProfile;

  // Create the context value including profile data
  const authState: AuthState = {
    user: authUser,
    loading: combinedLoading,
    emailVerified: authUser ? authUser.emailVerified : null,
    stripeAccountId: profile?.stripeAccountId || null, // Get ID from profile state
    stripeStatus: profile?.stripeStatus || null, // Get status from profile state
    loadingProfile: loadingProfile,
  };


  // --- Loading Check ---
  if (combinedLoading) {
    // Render a loading indicator or skeleton screen
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-secondary text-primary">
        <Loader2 className="h-12 w-12 animate-spin mb-4" />
        <p className="text-lg font-medium">Loading Authentication...</p>
      </div>
    );
  }
  // --- End Loading Check ---

  return (
    // Provide the extended authState object
    <AuthContext.Provider value={authState}>
      {children}
    </AuthContext.Provider>
  );
};

// useAuthContext hook remains the same
export const useAuthContext = (): AuthState => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};
