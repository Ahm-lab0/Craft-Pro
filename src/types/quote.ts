import type { Timestamp } from 'firebase/firestore'; // Import Timestamp type
import type { EstimateItem } from '@/types/estimate-types'; // Import EstimateItem type

export interface Quote {
  id: string;
  clientName: string; // This likely refers to the client's name for the quote itself
  description: string;
  total: number;
  status: 'draft' | 'sent' | 'accepted' | 'rejected';
  createdAt: Date;
  items?: EstimateItem[]; // Optional: Keep items if they are part of the main quote object
  clientId?: string; // Optional: Link to the client document in the clients collection

  // Client Approval Fields
  clientApproval?: {
    status: 'pending' | 'approved' | 'rejected';
    approvedAt: Timestamp | Date | null; // Allow Date for client-side convenience, Firestore Timestamp for storage
    clientName: string; // Name of the person approving/rejecting
    clientComment: string | null;
    clientSignatureUrl: string | null; // URL to the stored signature image
  };
  publicToken?: string; // Unique token for potential public sharing/acceptance link

  // New Fields for Follow-Ups
  lastRemindedAt?: Timestamp | Date | null; // When the last reminder was sent
  followUps?: {
    enabled: boolean; // Whether follow-ups are enabled for this specific estimate
    intervalDays: number; // How often (in days) to send follow-ups (if enabled)
  };
}
