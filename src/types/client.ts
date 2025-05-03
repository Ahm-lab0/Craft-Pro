// src/types/client.ts
import type { Timestamp } from 'firebase/firestore'; // Use client-side Timestamp

// Client Document structure based on Firestore model
export interface Client {
  id?: string; // Firestore ID (optional on creation)
  name: string;
  contact?: string; // Consolidated contact info, adjust if separate email/phone needed
  email?: string; // Keep separate email if needed
  phone?: string; // Keep separate phone if needed
  address?: string; // Added from ClientForm
  company?: string; // Added from ClientForm
  projects?: string[]; // Array of /projects/{projectId} references
  owner?: string; // User ID of the owner/creator (for security rules)
  createdAt?: Timestamp | Date;
  lastContacted?: Timestamp | Date; // Added from ClientForm
  notes?: string; // Added from ClientForm
  linkedEstimates?: string[]; // Added from ClientForm (array of estimate IDs)
}

// Type for creating a new client (omits ID and timestamps)
export type ClientCreate = Omit<Client, 'id' | 'createdAt' | 'lastContacted'> & {
   createdAt?: FieldValue; // Use FieldValue for serverTimestamp on create
   lastContacted?: FieldValue;
};

    