
import type { Timestamp } from 'firebase/firestore'; // Import Timestamp type

export interface Quote {
  id: string;
  clientName: string; // This likely refers to the client's name for the quote itself
  description: string;
  total: number;
  status: 'draft' | 'sent' | 'accepted' | 'rejected';
  createdAt: Date;
  items?: EstimateItem[]; // Optional: Keep items if they are part of the main quote object

  // New Fields
  clientApproval?: {
    status: 'pending' | 'approved' | 'rejected';
    approvedAt: Timestamp | Date | null; // Allow Date for client-side convenience, Firestore Timestamp for storage
    clientName: string; // Name of the person approving/rejecting
    clientComment: string | null;
    clientSignatureUrl: string | null; // URL to the stored signature image
  };
  publicToken?: string; // Unique token for potential public sharing/acceptance link
}

// Assuming EstimateItem is defined elsewhere, e.g., in estimate-types.ts
// Re-exporting here for context or import it if needed.
export interface EstimateItem {
  id: string;
  type: 'MATERIAL' | 'LABOR' | 'COST' | 'UNKNOWN';
  description: string;
  quantity: number | null;
  unitCost: number | null;
  total: number | null;
}

