// src/lib/auth.ts
// Placeholder for Authentication and Authorization utilities used by Cloud Functions.
// Implement the actual logic based on your Firebase Admin SDK setup.

import { auth as adminAuth } from 'firebase-admin'; // Use Firebase Admin SDK
import { db as adminDb } from '@/lib/firebase/server'; // Use Admin Firestore instance

// Define expected User structure after validation
interface ValidatedUser {
    uid: string;
    email?: string;
    role?: string; // Add role if it's part of your custom claims
}

/**
 * Validates a Firebase ID token using the Admin SDK.
 * @param idToken The Firebase ID token string.
 * @returns A promise resolving to the validated user object or null if invalid.
 * @throws Throws error if token is invalid or verification fails.
 */
export const validateUser = async (idToken: string | undefined): Promise<ValidatedUser | null> => {
    if (!idToken) {
        console.log("Validation Error: No ID token provided.");
        // Returning null or throwing depends on how you want to handle missing tokens
        // Throwing might be better for security checks.
        throw new Error('Authentication token is missing.');
    }

    let decodedToken;
    try {
        decodedToken = await adminAuth().verifyIdToken(idToken);
        console.log("Token validated successfully for UID:", decodedToken.uid);
    }catch (error: any) {
        if (error.code === 'auth/argument-error' || error.code === 'auth/invalid-argument')  {
            console.error("Token validation failed: Invalid or malformed token.", error);
            throw new Error('Invalid authentication token.');
        } else{
            console.error("Token validation failed:", error);
            throw new Error(`Token validation failed: ${error.message}`);
        }
    }
    return {
        uid: decodedToken.uid,
        email: decodedToken.email,
        role: decodedToken.role // Extract role if present in custom claims
    };
    
};


/**
 * Checks if a user is authorized to access a specific project.
 * Example: Checks if userId is in the project's 'members' array.
 * @param projectId The ID of the project.
 * @param userId The UID of the user.
 * @returns A promise resolving to true if authorized, false otherwise.
 * @throws Throws error if project fetch fails.
 */
export const projectAuthPolicy = async (projectId: string, userId: string): Promise<boolean> => {
    if (!projectId || !userId) {
        console.warn("Authorization Check Skipped: Missing projectId or userId.");
        return false;
    }

    try {
        const projectDoc = await adminDb().collection('projects').doc(projectId).get();

        if (!projectDoc.exists) {
             console.warn(`Authorization Check Failed: Project ${projectId} not found.`);
            return false; // Project doesn't exist
        }

        const projectData = projectDoc.data();
        // Example authorization logic: Check if user is the owner OR in a 'members' array
        const isOwner = projectData?.userId === userId; // Assuming 'userId' field stores the owner
        const isMember = Array.isArray(projectData?.members) && projectData.members.includes(userId);

        const authorized = isOwner || isMember; // Adjust logic as needed
        console.log(`Authorization check for project ${projectId}, user ${userId}: ${authorized ? 'Granted' : 'Denied'}`);
        return authorized;

    } catch (error:any) {
        console.error(`Error checking project authorization for project ${projectId}, user ${userId}:`, error);
    // Re-throw or return false depending on desired behavior on error
        throw new Error(`Failed to check project authorization: ${error.message}`);
    }
};
// Add other auth-related utilities if needed
    