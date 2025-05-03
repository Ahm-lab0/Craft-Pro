// src/components/RestrictedContent.tsx
"use client";
import React from 'react';
import { useAuthContext } from '@/contexts/auth-context'; // Use the correct Auth Context hook
import type { UserRole } from '@/types/roles'; // Import the role type

interface RestrictedContentProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  fallback?: React.ReactNode; // Optional fallback component/message
}

export function RestrictedContent({
  children,
  allowedRoles,
  fallback = <div className="text-sm text-muted-foreground italic">Access restricted.</div> // Default fallback
}: RestrictedContentProps) {
  const { user, loading } = useAuthContext(); // Get user and loading state

  // Get the role from custom claims
  // Need to cast customClaims as it's loosely typed by default
  const userRole = (user?.customClaims as { role?: UserRole })?.role;

  if (loading) {
    // Optionally show a loading indicator while auth state resolves
    // return <div className="text-sm text-muted-foreground">Checking permissions...</div>;
    return null; // Or return nothing while loading
  }

  // Check if the user's role is included in the allowed roles
  const isAllowed = userRole && allowedRoles.includes(userRole);

  if (!isAllowed) {
    return <>{fallback}</>; // Show fallback content if not allowed
  }

  return <>{children}</>; // Render children if allowed
}

// --- Example Usage ---
/*
import { RestrictedContent } from '@/components/RestrictedContent';
import { Button } from '@/components/ui/button';

function SomeComponent() {
  return (
    <div>
      <p>This content is visible to everyone.</p>

      <RestrictedContent allowedRoles={['admin']}>
        <Button variant="destructive">Delete Project (Admin Only)</Button>
      </RestrictedContent>

      <RestrictedContent allowedRoles={['contractor', 'admin']} fallback={<p>Contact admin for access.</p>}>
        <Button>Edit Estimate Details (Contractor/Admin)</Button>
      </RestrictedContent>

       <RestrictedContent allowedRoles={['client']}>
        <p>Welcome, Client!</p>
      </RestrictedContent>
    </div>
  );
}
*/

    