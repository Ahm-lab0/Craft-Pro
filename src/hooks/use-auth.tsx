
"use client";

import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
// Import auth instance, potentially undefined if initialization failed
import { auth, isFirebaseInitialized } from '@/lib/firebase/config';

export interface AuthState {
  user: User | null;
  loading: boolean;
  emailVerified: boolean | null; // Add emailVerified status
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    // Check if Firebase was initialized AND the auth service is available
    if (isFirebaseInitialized() && auth) {
      unsubscribe = onAuthStateChanged(auth, (user) => {
        setUser(user);
        setEmailVerified(user ? user.emailVerified : null); // Update emailVerified status
        setLoading(false);
        console.log("Auth state changed:", user?.uid);
      });
    } else {
      // If Firebase auth is not available (due to config errors), stop loading
      console.warn("useAuth: Firebase Auth service is not available. Cannot listen for auth state changes.");
      setLoading(false);
      setUser(null);
      setEmailVerified(null);
    }

    // Cleanup function
    return () => {
      if (unsubscribe) {
        unsubscribe();
         console.log("Auth listener unsubscribed.");
      }
    };
  }, []); // Empty dependency array means this runs once on mount

  return { user, loading, emailVerified }; // Return emailVerified
}
