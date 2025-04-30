// This file runs ONLY on the server (e.g., in API routes or Server Actions)
// It uses the Firebase Admin SDK, which requires service account credentials.

import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Import the admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import Firebase Admin Auth type explicitly
import type { DecodedIdToken } from 'firebase-admin/auth'; // Import type for user claims

// Define the possible roles for stricter typing
export type UserRole = 'free' | 'pro' | 'admin';

/**
 * Sets a custom user claim (role) for a specified user using the Firebase Admin SDK.
 * This function MUST run in a secure server environment.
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
    // If you need to preserve other claims, fetch existing claims first, merge, then set.
    await adminAuth.setCustomUserClaims(uid, { role: role });

    console.log(`Successfully set role '${role}' for user UID: ${uid}`);

    // Optional: Force refresh user token on client-side if needed immediately
    // This usually involves database triggers or signaling mechanisms.

  } catch (error: any) {
    console.error(`Error setting custom user claim for UID ${uid} to role ${role}:`, error);
    // Provide a more specific error message if possible
    throw new Error(`Failed to set user role. Reason: ${error.message || 'Unknown admin SDK error'}`);
  }
}

/**
 * Retrieves the custom claims (including the role) for a user.
 * This function MUST run in a secure server environment.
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
      // Handle specific errors like 'auth/user-not-found' if needed
     return null;
   }
}


/**
 * Middleware-like function to check if a user has the 'admin' role based on their claims.
 * Throws an error if the user is not an admin.
 * Assumes `user` object has a `customClaims` property (e.g., from decoded token).
 *
 * @param user The user object containing custom claims (e.g., from decoded ID token).
 *             Expected shape: { customClaims?: { role?: string } }
 * @throws Throws an error with message 'Access denied' if the user role is not 'admin'.
 */
export function requireAdminRole(user: { customClaims?: { role?: UserRole } } | null | undefined): void {
  if (user?.customClaims?.role !== 'admin') {
    console.warn("Admin access denied for user:", user?.customClaims); // Log denial attempts
    throw new Error('Access denied. Admin privileges required.');
  }
  console.log("Admin access granted."); // Log successful check
}


// --- Example Usage in an API Route or Server Action ---
/*
// Example API Route (e.g., /api/admin/set-user-pro)

import { NextRequest, NextResponse } from 'next/server';
import { setUserRole, requireAdminRole, getUserClaims } from '@/lib/admin/roles';
import { getFirebaseAdminApp } from '@/lib/firebase/server';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate the request itself (e.g., verify the *caller* is an admin)
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) {
       return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }
    const idToken = authorization.split('Bearer ')[1];
    const adminApp = getFirebaseAdminApp();
    const callerDecodedToken = await getAdminAuth(adminApp).verifyIdToken(idToken);

    // 2. Verify the CALLER has admin role
    requireAdminRole({ customClaims: callerDecodedToken }); // Throws if caller is not admin

    // 3. Get the target user UID from the request body
    const { targetUid } = await req.json();
    if (!targetUid) {
       return new NextResponse(JSON.stringify({ error: 'Target user UID is required' }), { status: 400 });
    }

    // 4. Set the target user's role to 'pro'
    await setUserRole(targetUid, 'pro');

    return NextResponse.json({ success: true, message: `User ${targetUid} role set to pro.` });

  } catch (error: any) {
    console.error("API Error setting user role:", error);
     if (error.message.startsWith('Access denied')) {
        return new NextResponse(JSON.stringify({ error: error.message }), { status: 403 }); // Forbidden
     }
    return new NextResponse(JSON.stringify({ error: 'Failed to process request.' }), { status: 500 });
  }
}
*/

// --- Important Considerations ---
// 1. Security: Ensure these functions are ONLY called from secure server-side environments.
//    NEVER expose the Firebase Admin SDK or service account credentials to the client.
// 2. Initialization: `getFirebaseAdminApp()` handles initializing the Admin SDK. Make sure
//    your service account credentials are correctly configured (via environment variables).
// 3. Claims Propagation: Custom claims are included in the user's ID token. The client
//    needs to refresh its ID token (e.g., by calling `user.getIdToken(true)`) after claims
//    are updated on the server to see the changes immediately. Otherwise, they propagate
//    within an hour.
