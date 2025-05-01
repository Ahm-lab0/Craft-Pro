// This file runs ONLY on the server (e.g., in API routes or Server Actions)
// It uses the Firebase Admin SDK, which requires service account credentials.

import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Import the admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import Firebase Admin Auth type explicitly
import type { DecodedIdToken } from 'firebase-admin/auth'; // Import type for user claims

// Define the possible roles internally for stricter typing
type UserRole = 'free' | 'pro' | 'admin';

/**
 * Sets a custom user claim (role) for a specified user using the Firebase Admin SDK.
 * This function MUST run in a secure server environment.
 * Exported as an async function.
 *
 * @param uid The Firebase UID of the user whose role needs to be set.
 * @param role The role to assign ('free', 'pro', or 'admin').
 * @throws Throws an error if the Admin SDK fails to set the claim.
 */
export async function setUserRole(uid: string, role: UserRole): Promise<void> {
  if (!uid) {
    throw new Error("User UID is required to set a role.");
  }
  if (!['free', 'pro', 'admin'].includes(role)) {
      throw new Error(`Invalid role specified: ${role}. Must be 'free', 'pro', or 'admin'.`);
  }

  try {
    const adminApp = getFirebaseAdminApp(); // Initialize/get Firebase Admin app
    const adminAuth = getAdminAuth(adminApp);

    // Set the custom claim. This overwrites any existing custom claims.
    await adminAuth.setCustomUserClaims(uid, { role: role });

    console.log(`Successfully set role '${role}' for user UID: ${uid}`);

  } catch (error: any) {
    console.error(`Error setting custom user claim for UID ${uid} to role ${role}:`, error);
    throw new Error(`Failed to set user role. Reason: ${error.message || 'Unknown admin SDK error'}`);
  }
}

/**
 * Retrieves the custom claims (including the role) for a user.
 * This function MUST run in a secure server environment.
 * Exported as an async function.
 *
 * @param uid The Firebase UID of the user.
 * @returns A promise that resolves to the user's custom claims object or null if not found/error.
 */
export async function getUserClaims(uid: string): Promise<DecodedIdToken['customClaims'] | null> {
   if (!uid) {
    console.error("Cannot get claims: User UID is required.");
    return null;
  }
   try {
    const adminApp = getFirebaseAdminApp();
    const adminAuth = getAdminAuth(adminApp);
    const userRecord = await adminAuth.getUser(uid);
    return userRecord.customClaims || null; // Return claims or null if none exist
   } catch (error: any) {
     console.error(`Error getting custom claims for UID ${uid}:`, error);
     return null;
   }
}


/**
 * Middleware-like function to check if a user has the 'admin' role based on their claims.
 * Throws an error if the user is not an admin.
 * Assumes `user` object has a `customClaims` property (e.g., from decoded token).
 * Exported as a synchronous function (allowed in server modules, but cannot be directly called by client components if marked 'use server').
 * Consider making async if it needs to perform async operations later.
 *
 * @param user The user object containing custom claims (e.g., from decoded ID token).
 *             Expected shape: { customClaims?: { role?: UserRole } }
 * @throws Throws an error with message 'Access denied' if the user role is not 'admin'.
 */
export function requireAdminRole(user: { customClaims?: { role?: UserRole } } | null | undefined): void {
  // Role type is internal, no need to export UserRole
  if (user?.customClaims?.role !== 'admin') {
    console.warn("Admin access denied for user:", user?.customClaims); // Log denial attempts
    throw new Error('Access denied. Admin privileges required.');
  }
  console.log("Admin access granted."); // Log successful check
}


// Example Usage remains the same conceptually, but UserRole type is not exported.
// --- Important Considerations remain the same ---
