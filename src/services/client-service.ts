// src/services/client-service.ts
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
import type { Client, ClientCreate } from "@/types/client"; // Import Client types

// --- Helper function to convert Timestamps ---
const convertTimestampToDate = (timestamp: any): Date | undefined => {
    if (!timestamp) return undefined;
    if (timestamp instanceof Date) return timestamp;
    if (timestamp instanceof Timestamp) return timestamp.toDate(); // Firebase Client SDK Timestamp
    // Add check for Admin SDK Timestamp if necessary
    // if (typeof timestamp === 'object' && timestamp !== null && typeof timestamp.toDate === 'function') return timestamp.toDate();
    return undefined; // Return undefined for invalid formats
};


/**
 * Fetches a single client document by its ID.
 * Assumes client-side execution and requires the client to be owned by the current user.
 *
 * @param clientId The ID of the client to fetch.
 * @returns A promise resolving to the Client object or null if not found or not owned by user.
 * @throws If Firestore is unavailable or query fails.
 */
export const getClient = async (clientId: string): Promise<Client | null> => {
  if (!db) throw new Error("Firestore is not initialized.");
  if (!auth?.currentUser?.uid) throw new Error("User not authenticated.");
  if (!clientId) throw new Error("Client ID is required.");

  try {
    // Construct path assuming clients are nested under users
    const docRef = doc(db, "users", auth.currentUser.uid, "clients", clientId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      console.log(`Client not found: ${clientId} for user ${auth.currentUser.uid}`);
      return null;
    }

    const data = docSnap.data();
    const client: Client = {
      id: docSnap.id,
      name: data.name,
      contact: data.contact,
      email: data.email,
      phone: data.phone,
      address: data.address,
      company: data.company,
      projects: data.projects,
      owner: data.owner, // Include owner if present
      createdAt: convertTimestampToDate(data.createdAt),
      lastContacted: convertTimestampToDate(data.lastContacted),
      notes: data.notes,
      linkedEstimates: data.linkedEstimates,
    };
    return client;
  } catch (error: any) {
     console.error(`Error fetching client ${clientId}:`, error);
     throw new Error(`Failed to fetch client: ${error.message}`);
  }
};

/**
 * Fetches all clients belonging to the currently authenticated user.
 * Assumes client-side execution.
 *
 * @returns A promise resolving to an array of Client objects.
 * @throws If user is not authenticated, Firestore is unavailable, or query fails.
 */
export const getAllClients = async (): Promise<Client[]> => {
    if (!db) throw new Error("Firestore is not initialized.");
    if (!auth?.currentUser?.uid) throw new Error("User not authenticated.");

    const userId = auth.currentUser.uid;

    try {
        const clientsQuery = query(
            collection(db, "users", userId, "clients"),
            orderBy("name", "asc") // Order by name, for example
        );
        const querySnapshot = await getDocs(clientsQuery);

        const clients: Client[] = querySnapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
            id: docSnap.id,
            name: data.name,
            contact: data.contact,
            email: data.email,
            phone: data.phone,
            address: data.address,
            company: data.company,
            projects: data.projects,
            owner: data.owner,
            createdAt: convertTimestampToDate(data.createdAt),
            lastContacted: convertTimestampToDate(data.lastContacted),
            notes: data.notes,
            linkedEstimates: data.linkedEstimates,
            };
        });
        return clients;
    } catch (error: any) {
        console.error(`Error fetching clients for user ${userId}:`, error);
        throw new Error(`Failed to fetch clients: ${error.message}`);
    }
};


/**
 * Creates a new client document in Firestore for the authenticated user.
 * Assumes client-side execution.
 *
 * @param client The client data to create (excluding ID, timestamps).
 * @returns A promise resolving to the ID of the newly created client.
 * @throws If user is not authenticated, Firestore is unavailable, or write fails.
 */
export const createClient = async (client: ClientCreate): Promise<string> => {
  if (!db) throw new Error("Firestore is not initialized.");
  if (!auth?.currentUser?.uid) throw new Error("User must be authenticated to create a client.");

  const userId = auth.currentUser.uid;

  try {
    const clientsCollection = collection(db, "users", userId, "clients");
    const docRef = await addDoc(clientsCollection, {
      ...client,
      owner: userId, // Ensure owner is set
      projects: client.projects || [], // Initialize projects array
      linkedEstimates: client.linkedEstimates || [], // Initialize estimates array
      createdAt: serverTimestamp(), // Use server timestamp
      lastContacted: serverTimestamp() // Use server timestamp
    });
    console.log(`Client created with ID: ${docRef.id}`);
    return docRef.id;
  } catch (error: any) {
      console.error("Error creating client:", error);
      throw new Error(`Failed to create client: ${error.message}`);
  }
};

/**
 * Updates an existing client document in Firestore.
 * Assumes client-side execution.
 *
 * @param clientId The ID of the client to update.
 * @param updates An object containing the fields to update.
 * @returns A promise that resolves when the update is complete.
 * @throws If user is not authenticated, Firestore is unavailable, or update fails.
 */
export const updateClient = async (clientId: string, updates: Partial<Client>): Promise<void> => {
   if (!db) throw new Error("Firestore is not initialized.");
   if (!auth?.currentUser?.uid) throw new Error("User must be authenticated to update a client.");
   if (!clientId) throw new Error("Client ID is required to update.");

  const userId = auth.currentUser.uid;

  try {
    const clientRef = doc(db, "users", userId, "clients", clientId);
    // Ensure owner field isn't accidentally overwritten if present in updates
    const { owner, ...validUpdates } = updates;
    await updateDoc(clientRef, {
        ...validUpdates,
        lastContacted: serverTimestamp() // Always update lastContacted on update
    });
    console.log(`Client ${clientId} updated.`);
  } catch (error: any) {
      console.error(`Error updating client ${clientId}:`, error);
      throw new Error(`Failed to update client: ${error.message}`);
  }
};


/**
 * Deletes a client document from Firestore.
 * Assumes client-side execution.
 *
 * @param clientId The ID of the client to delete.
 * @returns A promise that resolves when the deletion is complete.
 * @throws If user is not authenticated, Firestore is unavailable, or delete fails.
 */
export const deleteClient = async (clientId: string): Promise<void> => {
    if (!db) throw new Error("Firestore is not initialized.");
    if (!auth?.currentUser?.uid) throw new Error("User must be authenticated to delete a client.");
    if (!clientId) throw new Error("Client ID is required to delete.");

    const userId = auth.currentUser.uid;

    try {
        const clientRef = doc(db, "users", userId, "clients", clientId);
        await deleteDoc(clientRef);
        console.log(`Client ${clientId} deleted.`);
    } catch (error: any) {
        console.error(`Error deleting client ${clientId}:`, error);
        throw new Error(`Failed to delete client: ${error.message}`);
    }
};

    