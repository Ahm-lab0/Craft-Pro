// src/services/estimate-service.ts
'use server'; // Mark as server-only if using Firebase Admin SDK

// Use client SDK imports for now
import { db, auth } from "@/lib/firebase/config";
import {
  collection,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  Timestamp // Import Timestamp for type checking/conversion
} from "firebase/firestore";
import type { Quote } from "@/types/quote"; // Import Quote type
import type { EstimateItem } from "@/types/estimate-types"; // Import EstimateItem type
import { v4 as uuidv4 } from 'uuid'; // For generating public token

// --- Helper function to convert Timestamps ---
const convertTimestampToDate = (timestamp: any): Date | undefined => {
    if (!timestamp) return undefined;
    if (timestamp instanceof Date) return timestamp;
    if (timestamp instanceof Timestamp) return timestamp.toDate(); // Firebase Client SDK Timestamp
    return undefined; // Return undefined for invalid formats
};

/**
 * Fetches a single estimate document by its ID for the current user.
 * Assumes client-side execution.
 *
 * @param estimateId The ID of the estimate to fetch.
 * @returns A promise resolving to the Quote object or null if not found.
 * @throws If Firestore is unavailable, user not authenticated, or query fails.
 */
export const getEstimate = async (estimateId: string): Promise<Quote | null> => {
  if (!db) throw new Error("Firestore is not initialized.");
  if (!auth?.currentUser?.uid) throw new Error("User not authenticated.");
  if (!estimateId) throw new Error("Estimate ID is required.");

  const userId = auth.currentUser.uid;

  try {
    const docRef = doc(db, "users", userId, "estimates", estimateId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      console.log(`Estimate not found: ${estimateId} for user ${userId}`);
      return null;
    }

    const data = docSnap.data();
    // Perform detailed conversion and default setting as in useEstimate hook
    const quoteData: Quote = {
        id: docSnap.id,
        clientName: data.clientName || 'N/A',
        description: data.description || '',
        total: typeof data.total === 'number' ? data.total : 0,
        status: data.status || 'draft',
        createdAt: convertTimestampToDate(data.createdAt) || new Date(),
        items: data.items || [],
        clientId: data.clientId,
        clientApproval: data.clientApproval ? {
            status: data.clientApproval.status || 'pending',
            approvedAt: convertTimestampToDate(data.clientApproval.approvedAt),
            clientName: data.clientApproval.clientName || '',
            clientComment: data.clientApproval.clientComment || null,
            clientSignatureUrl: data.clientApproval.clientSignatureUrl || null,
        } : {
            status: 'pending', approvedAt: null, clientName: '', clientComment: null, clientSignatureUrl: null
        },
        publicToken: data.publicToken || undefined,
        lastRemindedAt: convertTimestampToDate(data.lastRemindedAt),
        followUps: data.followUps || { enabled: true, intervalDays: 3 }, // Provide default
    };
    return quoteData;
  } catch (error: any) {
     console.error(`Error fetching estimate ${estimateId}:`, error);
     throw new Error(`Failed to fetch estimate: ${error.message}`);
  }
};

/**
 * Fetches all estimates belonging to the currently authenticated user.
 * Assumes client-side execution.
 *
 * @returns A promise resolving to an array of Quote objects.
 * @throws If user is not authenticated, Firestore is unavailable, or query fails.
 */
export const getAllEstimates = async (): Promise<Quote[]> => {
    if (!db) throw new Error("Firestore is not initialized.");
    if (!auth?.currentUser?.uid) throw new Error("User not authenticated.");

    const userId = auth.currentUser.uid;

    try {
        const estimatesQuery = query(
            collection(db, "users", userId, "estimates"),
            orderBy("createdAt", "desc") // Order by creation date
        );
        const querySnapshot = await getDocs(estimatesQuery);

        const estimates: Quote[] = querySnapshot.docs.map(docSnap => {
        const data = docSnap.data();
         // Perform detailed conversion and default setting as in useEstimate hook
        return {
            id: docSnap.id,
            clientName: data.clientName || 'N/A',
            description: data.description || '',
            total: typeof data.total === 'number' ? data.total : 0,
            status: data.status || 'draft',
            createdAt: convertTimestampToDate(data.createdAt) || new Date(),
            items: data.items || [],
            clientId: data.clientId,
            clientApproval: data.clientApproval ? {
                status: data.clientApproval.status || 'pending',
                approvedAt: convertTimestampToDate(data.clientApproval.approvedAt),
                clientName: data.clientApproval.clientName || '',
                clientComment: data.clientApproval.clientComment || null,
                clientSignatureUrl: data.clientApproval.clientSignatureUrl || null,
            } : {
                status: 'pending', approvedAt: null, clientName: '', clientComment: null, clientSignatureUrl: null
            },
            publicToken: data.publicToken || undefined,
            lastRemindedAt: convertTimestampToDate(data.lastRemindedAt),
            followUps: data.followUps || { enabled: true, intervalDays: 3 }, // Default
            };
        });
        return estimates;
    } catch (error: any) {
        console.error(`Error fetching estimates for user ${userId}:`, error);
        throw new Error(`Failed to fetch estimates: ${error.message}`);
    }
};


/**
 * Creates a new estimate document in Firestore for the authenticated user.
 * Initializes clientApproval and generates a publicToken.
 * Assumes client-side execution.
 *
 * @param estimateData The initial estimate data (excluding ID, timestamps, approval, token).
 * @returns A promise resolving to the ID of the newly created estimate.
 * @throws If user is not authenticated, Firestore is unavailable, or write fails.
 */
export const createEstimate = async (estimateData: Omit<Quote, 'id' | 'createdAt' | 'clientApproval' | 'publicToken' | 'lastRemindedAt' | 'followUps'>): Promise<string> => {
  if (!db) throw new Error("Firestore is not initialized.");
  if (!auth?.currentUser?.uid) throw new Error("User must be authenticated to create an estimate.");

  const userId = auth.currentUser.uid;

  try {
    const estimatesCollection = collection(db, "users", userId, "estimates");
    const publicToken = uuidv4(); // Generate unique token

    const docRef = await addDoc(estimatesCollection, {
      ...estimateData,
      userId: userId, // Ensure userId is stored
      createdAt: serverTimestamp(), // Use server timestamp
      status: estimateData.status || 'draft', // Default status
      total: estimateData.total || 0, // Default total
      items: estimateData.items || [], // Default items
      clientApproval: { // Initialize approval status
        status: 'pending',
        approvedAt: null,
        clientName: '',
        clientComment: null,
        clientSignatureUrl: null,
      },
      publicToken: publicToken, // Add the generated token
      lastRemindedAt: null, // Initialize reminder timestamp
      followUps: { enabled: true, intervalDays: 3 }, // Default follow-up settings
    });
    console.log(`Estimate created with ID: ${docRef.id} and Token: ${publicToken}`);
    return docRef.id;
  } catch (error: any) {
      console.error("Error creating estimate:", error);
      throw new Error(`Failed to create estimate: ${error.message}`);
  }
};

/**
 * Updates an existing estimate document in Firestore.
 * Assumes client-side execution.
 *
 * @param estimateId The ID of the estimate to update.
 * @param updates An object containing the fields to update. Cannot update clientApproval or publicToken directly with this function.
 * @returns A promise that resolves when the update is complete.
 * @throws If user is not authenticated, Firestore is unavailable, or update fails.
 */
export const updateEstimate = async (estimateId: string, updates: Partial<Omit<Quote, 'id' | 'clientApproval' | 'publicToken' | 'createdAt'>>): Promise<void> => {
   if (!db) throw new Error("Firestore is not initialized.");
   if (!auth?.currentUser?.uid) throw new Error("User must be authenticated to update an estimate.");
   if (!estimateId) throw new Error("Estimate ID is required to update.");

  const userId = auth.currentUser.uid;

  try {
    const estimateRef = doc(db, "users", userId, "estimates", estimateId);
    // Exclude fields that shouldn't be updated directly here
    const { clientApproval, publicToken, createdAt, userId: _, ...validUpdates } = updates as any;

    await updateDoc(estimateRef, {
        ...validUpdates,
        // updatedAt: serverTimestamp() // Consider adding an updatedAt field
    });
    console.log(`Estimate ${estimateId} updated.`);
  } catch (error: any) {
      console.error(`Error updating estimate ${estimateId}:`, error);
      throw new Error(`Failed to update estimate: ${error.message}`);
  }
};


/**
 * Deletes an estimate document from Firestore.
 * Assumes client-side execution.
 *
 * @param estimateId The ID of the estimate to delete.
 * @returns A promise that resolves when the deletion is complete.
 * @throws If user is not authenticated, Firestore is unavailable, or delete fails.
 */
export const deleteEstimate = async (estimateId: string): Promise<void> => {
    if (!db) throw new Error("Firestore is not initialized.");
    if (!auth?.currentUser?.uid) throw new Error("User must be authenticated to delete an estimate.");
    if (!estimateId) throw new Error("Estimate ID is required to delete.");

    const userId = auth.currentUser.uid;

    try {
        const estimateRef = doc(db, "users", userId, "estimates", estimateId);
        await deleteDoc(estimateRef);
        console.log(`Estimate ${estimateId} deleted.`);
    } catch (error: any) {
        console.error(`Error deleting estimate ${estimateId}:`, error);
        throw new Error(`Failed to delete estimate: ${error.message}`);
    }
};

// Note: Functions for updating clientApproval are typically handled separately,
// often via a dedicated server action/API route triggered by the public approval page.

    