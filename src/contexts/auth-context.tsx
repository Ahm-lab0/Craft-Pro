
"use client";

import type { User } from 'firebase/auth';
import React, { createContext, useContext } from 'react';
import { useAuth, type AuthState } from '@/hooks/use-auth'; // Import AuthState type
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton for loading state

// Use AuthState from the hook for the context type
type AuthContextType = AuthState;

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const authState = useAuth(); // Get the full auth state object

  // TEMPORARILY DISABLED loading check to bypass login during development
  // if (authState.loading) {
  //   // Render a loading indicator or skeleton screen while checking auth state
  //   return (
  //     <div className="flex items-center justify-center min-h-screen">
  //       <Skeleton className="h-12 w-1/2 rounded-md" />
  //     </div>
  //   );
  // }

  return (
    // Provide the entire authState object (user, loading, emailVerified)
    <AuthContext.Provider value={authState}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};

