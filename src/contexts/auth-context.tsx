// src/contexts/auth-context.tsx
'use client'; // Context needs to be client-side

import type { User } from 'firebase/auth';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth'; // Import signOut
// Import auth instance, potentially undefined if initialization failed
import { auth, isFirebaseInitialized } from '@/lib/firebase/config';
import { useRouter, usePathname } from 'next/navigation'; // Import useRouter
import type { UserRole } from '@/types/roles'; // Import role type
import type { UserProfile } from '@/types/user'; // Import UserProfile type

// Define the shape of the context value
export interface AuthContextType {
  user: (User & { customClaims?: UserProfile }) | null; // Add custom claims to user type
  loading: boolean;
  emailVerified: boolean | null; // Add emailVerified status
  role: UserRole | null; // Add user role
}

// Create the context with a default value (null for user initially)
const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true, // Start in loading state
  emailVerified: null,
  role: null,
});

// Create the provider component
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<(User & { customClaims?: UserProfile }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null);
  const [role, setRole] = useState<UserRole | null>(null); // State for role
  const router = useRouter();
  const pathname = usePathname();

  const isUnprotectedPath = (path: string) => {
       const unprotected = [
           '/login',
           '/signup',
           '/forgot-password',
           '/verify-email',
           '/terms-of-service',
           '/privacy-policy',
       ];
       // Also allow public estimate path
       return unprotected.some(p => path.startsWith(p)) || path.startsWith('/public/estimate/');
  };


  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    const isBrowser = typeof window !== 'undefined';

    // Check if Firebase was initialized AND the auth service is available
    if (isFirebaseInitialized() && auth && isBrowser) {
      unsubscribe = onAuthStateChanged(auth, async (userAuth) => {
        console.log("AuthProvider: Auth state change detected. User:", userAuth?.uid);
        setLoading(true); // Set loading true while checking claims/verification

        if (userAuth) {
           // Fetch claims and update state
           try {
             // Force refresh to get latest claims and email verification status
             const tokenResult = await userAuth.getIdTokenResult(true);
             const claims = tokenResult.claims as { role?: UserRole, emailVerified?: boolean }; // Explicitly type claims
             console.log("AuthProvider: Fetched token claims:", claims);
             setRole(claims.role || null);
             setEmailVerified(claims.emailVerified === true); // Explicitly check for true

             // Augment user object with claims
             setUser({ ...userAuth, customClaims: claims });

             // Redirect logic AFTER getting claims
             if (!claims.emailVerified && !isUnprotectedPath(pathname) && pathname !== '/verify-email') {
               console.log(`AuthProvider: User ${userAuth.uid} not verified, redirecting to /verify-email from ${pathname}`);
                // Use replace to avoid adding verify-email to history if user navigates back
               router.replace('/verify-email');
             } else if (claims.emailVerified && (pathname === '/login' || pathname === '/signup' || pathname === '/verify-email')) {
               // If verified and on a public/auth page, redirect to main app
               console.log(`AuthProvider: User ${userAuth.uid} verified, redirecting from ${pathname} to /`);
               router.replace('/'); // Use replace to avoid adding login/signup/verify to history
             }

           } catch (error) {
             console.error("AuthProvider: Error fetching custom claims:", error);
              // If token fetching fails, treat as logged out for safety
              await signOut(auth).catch(err => console.error("AuthProvider: Error signing out after claim fetch failure:", err));
             setUser(null);
             setRole(null);
             setEmailVerified(null);
             // Redirect if on a protected path after sign-out due to error
             if (!isUnprotectedPath(pathname)) {
                  console.log(`AuthProvider: Error fetching claims, redirecting from protected path ${pathname} to /login`);
                  router.replace('/login');
             }
           } finally {
             setLoading(false); // Stop loading after checks
           }
        } else {
           // No user logged in
           setUser(null);
           setRole(null);
           setEmailVerified(null);
           setLoading(false);
           // Redirect if not on an unprotected path
           if (!isUnprotectedPath(pathname)) {
              console.log(`AuthProvider: No user, redirecting from protected path ${pathname} to /login`);
              router.replace('/login'); // Use replace
           }
        }
      }, (error) => {
         // Handle errors during listener setup/execution
         console.error("AuthProvider: Error in onAuthStateChanged listener:", error);
         setUser(null);
         setRole(null);
         setEmailVerified(null);
         setLoading(false);
      });
    } else {
      // If Firebase auth is not available or not in browser, stop loading
      if (!isBrowser) {
        console.log("AuthProvider: Not in browser environment.");
      } else {
        console.warn("AuthProvider: Firebase Auth service is not available. Cannot listen for auth state changes.");
      }
      setLoading(false);
      setUser(null);
      setRole(null);
      setEmailVerified(null);
       // Redirect if not on an unprotected path and auth is not available
      if (!isUnprotectedPath(pathname)) {
        console.log(`AuthProvider: No auth service, redirecting from protected path ${pathname} to /login`);
        router.replace('/login'); // Use replace
      }
    }

    // Cleanup function
    return () => {
      if (unsubscribe) {
        unsubscribe();
        console.log("AuthProvider: Auth listener unsubscribed.");
      }
    };
  }, [router, pathname]); // Add router and pathname as dependencies

  // Value provided to consuming components
  const value: AuthContextType = { user, loading, emailVerified, role };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook to use the auth context
export function useAuthContext(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
