// src/services/user-service.ts
'use server'; // Mark as server-only if using Firebase Admin SDK

// Use client SDK imports for now
import { db, auth } from "@/lib/firebase/config";
import {
  collection,
  doc,
  getDoc,
  setDoc, // Use setDoc for creating/overwriting user doc
  updateDoc,
  serverTimestamp,
  Timestamp // Import Timestamp for type checking/conversion
} from "firebase/firestore";
import type { UserProfile } from "@/contexts/auth-context"; // Assuming UserProfile type is defined here or in types/user.ts

// --- Helper function to convert Timestamps ---
const convertTimestampToDate = (timestamp: any): Date | undefined => {
    if (!timestamp) return undefined;
    if (timestamp instanceof Date) return timestamp;
    if (timestamp instanceof Timestamp) return timestamp.toDate(); // Firebase Client SDK Timestamp
    return undefined; // Return undefined for invalid formats
};


/**
 * Fetches a user profile document by user ID.
 * Assumes client-side execution.
 *
 * @param userId The ID of the user profile to fetch.
 * @returns A promise resolving to the UserProfile object or null if not found.
 * @throws If Firestore is unavailable or query fails.
 */
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  if (!db) throw new Error("Firestore is not initialized.");
  if (!userId) throw new Error("User ID is required.");

  try {
    const docRef = doc(db, "users", userId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      console.log("User profile not found:", userId);
      return null;
    }

    const data = docSnap.data();
    const profile: UserProfile = {
      // Map fields from Firestore document to UserProfile type
      email: data.email, // Assuming email is stored
      role: data.role, // Assuming role is stored
      recentProjects: data.recentProjects || [],
      authProvider: data.authProvider,
      stripeAccountId: data.stripeAccountId,
      stripeStatus: data.stripeStatus,
      // Add other fields and perform necessary conversions (like timestamps)
      // Example: createdAt: convertTimestampToDate(data.createdAt),
    };
    return profile;
  } catch (error: any) {
     console.error(`Error fetching user profile ${userId}:`, error);
     throw new Error(`Failed to fetch user profile: ${error.message}`);
  }
};


/**
 * Creates or completely overwrites a user profile document.
 * Typically used during signup or initial profile setup.
 * Assumes client-side execution. Requires authenticated user matching userId.
 *
 * @param userId The ID for the user document.
 * @param profileData The full profile data to set.
 * @returns A promise that resolves when the operation is complete.
 * @throws If user is not authenticated, Firestore is unavailable, or write fails.
 */
export const setUserProfile = async (userId: string, profileData: UserProfile): Promise<void> => {
  if (!db) throw new Error("Firestore is not initialized.");
  if (!auth?.currentUser || auth.currentUser.uid !== userId) {
      throw new Error("User must be authenticated as the target user to set profile.");
  }
  if (!userId) throw new Error("User ID is required.");

  try {
    const userRef = doc(db, "users", userId);
    // Add creation timestamp if not already present
    const dataToSet = {
        ...profileData,
        createdAt: profileData.createdAt || serverTimestamp(), // Add createdAt if missing
        updatedAt: serverTimestamp(), // Always set updatedAt
    };
    await setDoc(userRef, dataToSet); // Use setDoc to create or overwrite
    console.log(`User profile set/created for ID: ${userId}`);
  } catch (error: any) {
      console.error("Error setting user profile:", error);
      throw new Error(`Failed to set user profile: ${error.message}`);
  }
};

/**
 * Updates specific fields within an existing user profile document.
 * Uses updateDoc, which fails if the document doesn't exist.
 * Assumes client-side execution. Requires authenticated user matching userId.
 *
 * @param userId The ID of the user document to update.
 * @param updates An object containing the fields to update.
 * @returns A promise that resolves when the update is complete.
 * @throws If user is not authenticated, Firestore is unavailable, or update fails.
 */
export const updateUserProfile = async (userId: string, updates: Partial<UserProfile>): Promise<void> => {
   if (!db) throw new Error("Firestore is not initialized.");
   if (!auth?.currentUser || auth.currentUser.uid !== userId) {
      throw new Error("User must be authenticated as the target user to update profile.");
   }
   if (!userId) throw new Error("User ID is required to update.");

   // Prevent accidental update of sensitive fields like 'role' from client-side
   const { role, ...safeUpdates } = updates;
   if (role) {
       console.warn("Attempted to update 'role' from client-side UserService. This should be handled by secure server-side functions.");
       // Optionally throw an error here or just ignore the role update
       // throw new Error("Role updates must be performed server-side.");
   }

  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
        ...safeUpdates,
        updatedAt: serverTimestamp() // Always update timestamp
    });
    console.log(`User profile updated for ID: ${userId}`);
  } catch (error: any) {
      console.error(`Error updating user profile ${userId}:`, error);
      throw new Error(`Failed to update user profile: ${error.message}`);
  }
};

// Note: Role assignment should ONLY be handled server-side (e.g., using the Admin SDK
// in a Cloud Function or a secure API route) to prevent unauthorized privilege escalation.
// The client-side `updateUserProfile` should explicitly disallow role changes.

// Example of a function that might be called server-side (using Admin SDK)
/*
import { getFirebaseAdminApp } from '@/lib/firebase/server';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import type { UserRole } from '@/types/roles';

export async function assignUserRoleAdmin(targetUserId: string, role: UserRole): Promise<void> {
    if (!['admin', 'user', 'guest'].includes(role)) { // Validate role server-side
        throw new Error(`Invalid role: ${role}`);
    }
    try {
        const adminApp = getFirebaseAdminApp();
        const adminAuth = getAdminAuth(adminApp);
        await adminAuth.setCustomUserClaims(targetUserId, { role });
        console.log(`Admin: Successfully set role '${role}' for user ${targetUserId}`);
        // Optionally update Firestore doc as well if needed for client-side display
        // const db = getFirestore(adminApp);
        // await db.collection('users').doc(targetUserId).update({ role });
    } catch (error: any) {
        console.error(`Admin: Failed to set role for user ${targetUserId}:`, error);
        throw new Error(`Failed to assign role: ${error.message}`);
    }
}
*/

    