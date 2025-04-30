
"use client";

import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { auth } from '@/lib/firebase/config';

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
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setEmailVerified(user ? user.emailVerified : null); // Update emailVerified status
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { user, loading, emailVerified }; // Return emailVerified
}
