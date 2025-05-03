// src/ai/flows/assignRole.ts
'use server';
/**
 * @fileOverview Defines a Genkit flow to assign a role to a user in Firestore and Firebase Auth custom claims.
 *
 * - assignRoleFlow - The main Genkit flow function.
 * - AssignRoleInput - Input schema (userId, role).
 * - AssignRoleOutput - Output schema (success flag).
 */

import { defineFlow } from '@genkit-ai/flow';
import { z } from 'zod';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Use Firebase Admin Auth
import { getFirestore } from 'firebase-admin/firestore';
import type { UserRole } from '@/types/roles'; // Import the UserRole type

// Define the valid roles using the imported type
const validRoles: UserRole[] = ['contractor', 'client', 'admin', 'free', 'pro'];

// Input Schema using Zod and refine for valid roles
const AssignRoleInputSchema = z.object({
  userId: z.string().min(1, "User ID cannot be empty."),
  // Ensure the role is one of the valid UserRole types
  role: z.string().refine((val): val is UserRole => validRoles.includes(val as UserRole), {
    message: `Invalid role. Must be one of: ${validRoles.join(', ')}`,
  }),
});
export type AssignRoleInput = z.infer<typeof AssignRoleInputSchema>;

// Output Schema
const AssignRoleOutputSchema = z.object({
  success: z.boolean(),
});
export type AssignRoleOutput = z.infer<typeof AssignRoleOutputSchema>;


// Internal flow definition
const assignRoleInternalFlow = defineFlow(
  {
    name: 'assignRoleFlow', // Use consistent naming
    inputSchema: AssignRoleInputSchema,
    outputSchema: AssignRoleOutputSchema,
    description: "Assigns a role to a user in Firestore and Firebase Auth custom claims.",
  },
  async ({ userId, role }: AssignRoleInput): Promise<AssignRoleOutput> => {
    console.log(`[Assign Role Flow] Attempting to assign role '${role}' to user '${userId}'`);

    try {
        const adminApp = getFirebaseAdminApp();
        const adminAuth = getAdminAuth(adminApp);
        const db = getFirestore(adminApp);

        // 1. Update Firestore document (optional, depends on if you store role there too)
        const userDocRef = db.collection('users').doc(userId);
        await userDocRef.set({ // Use set with merge:true to create or update
            role: role,
            roleUpdatedAt: new Date(), // Add a timestamp for when the role was last updated
        }, { merge: true });
        console.log(`[Assign Role Flow] Firestore role updated for user ${userId}.`);


        // 2. Set Firebase Custom Claim (primary method for security rules)
        // This overwrites existing custom claims, so if you have others, merge them here.
        const existingClaims = (await adminAuth.getUser(userId)).customClaims || {};
        await adminAuth.setCustomUserClaims(userId, { ...existingClaims, role: role });
        console.log(`[Assign Role Flow] Firebase custom claims set for user ${userId}.`);

        return { success: true };

    } catch (error: any) {
        console.error(`[Assign Role Flow] Failed to assign role:`, error);
        // Optionally, log the error more formally using your error logging utility
        // await logError('assign_role_flow_error', error, null, { userId, role });
        return { success: false }; // Indicate failure
        // Consider throwing the error if the caller needs to handle it specifically
        // throw new Error(`Failed to assign role: ${error.message}`);
    }
  }
);

/**
 * Exported async function wrapper for the assignRoleFlow.
 */
export async function assignRole(input: AssignRoleInput): Promise<AssignRoleOutput> {
    return assignRoleInternalFlow(input);
}

    