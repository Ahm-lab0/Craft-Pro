// src/types/invoice.ts

import type { Timestamp } from 'firebase/firestore';

// Define the structure for invoice items
interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  // Calculated total for convenience, maybe? total = quantity * unitPrice
  total?: number;
}

// Define the structure for payment history entries
interface PaymentHistoryEntry {
  date: Timestamp;
  amount: number;
  method: string; // e.g., 'stripe', 'check', 'cash'
  stripePaymentIntentId?: string; // Optional Stripe payment ID
}

// Define the main Invoice interface
export interface Invoice {
  id?: string; // Optional: Firestore document ID can be added when fetching
  estimateId: string; // Reference to the original estimate
  clientId: string; // Reference to the client document
  status: "draft" | "sent" | "paid" | "overdue";
  items: InvoiceItem[];
  dueDate: Timestamp;
  amountDue: number; // Total calculated amount for the invoice
  amountPaid: number; // Total amount paid so far
  stripeInvoiceId?: string; // Optional: Stripe Invoice ID if created via Stripe
  paymentHistory: PaymentHistoryEntry[];
  createdAt?: Timestamp; // Optional: Track creation time
  updatedAt?: Timestamp; // Optional: Track last update time
  userId: string; // Associate with a user
}
