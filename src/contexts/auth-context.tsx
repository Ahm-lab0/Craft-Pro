
"use client";

import type { User } from 'firebase/auth';
// Ensure standard React import for createContext
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth, type AuthState } from '@/hooks/use-auth'; // Import AuthState type
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton for loading state
import { Loader2 } from 'lucide-react'; // Import Loader2 for a better loading indicator

// Use AuthState from the hook for the context type
type AuthContextType = AuthState;

// Define the context with createContext directly from the React import
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const authState = useAuth(); // Get the full auth state object

  // --- Re-enable Loading Check ---
  if (authState.loading) {
    // Render a loading indicator or skeleton screen while checking auth state
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-secondary text-primary">
        <Loader2 className="h-12 w-12 animate-spin mb-4" />
        <p className="text-lg font-medium">Loading Authentication...</p>
        {/* Optional: Add a skeleton layout for a smoother transition */}
        {/* <Skeleton className="h-12 w-1/2 rounded-md mt-4" /> */}
      </div>
    );
  }
  // --- End Re-enable Loading Check ---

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
