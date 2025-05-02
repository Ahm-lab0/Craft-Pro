
import type { Quote } from '@/types/quote';
import { db, auth } from '@/lib/firebase/config'; // Import db and auth
import { doc, getDoc } from 'firebase/firestore';

/**
 * Asynchronously retrieves a specific quote from Firestore by its ID
 * for the currently authenticated user.
 *
 * @param quoteId The ID of the quote to retrieve.
 * @returns A promise that resolves to the Quote object or null if not found or error occurs.
 */
export async function getQuote(quoteId: string): Promise<Quote | null> {
  const user = auth?.currentUser; // Get current user from auth instance

  if (!user) {
    console.error("getQuote Error: No authenticated user found.");
    return null; // Cannot fetch without user context
  }

  if (!db) {
    console.error("getQuote Error: Firestore database instance is not available.");
    return null; // Firestore not initialized
  }

  try {
    // Construct the path using the authenticated user's UID
    const quoteRef = doc(db, 'users', user.uid, 'estimates', quoteId);
    console.log(`Attempting to fetch quote from path: ${quoteRef.path}`);
    const quoteSnap = await getDoc(quoteRef);

    if (quoteSnap.exists()) {
      const data = quoteSnap.data();
      console.log(`Quote ${quoteId} found for user ${user.uid}.`); // Removed data log for brevity

      // Convert Firestore Timestamps in clientApproval to Date objects if they exist
      let approvedAtDate: Date | null = null;
      if (data.clientApproval?.approvedAt?.toDate) {
          approvedAtDate = data.clientApproval.approvedAt.toDate();
      } else if (data.clientApproval?.approvedAt instanceof Date) {
          approvedAtDate = data.clientApproval.approvedAt; // Already a Date
      }


      const quoteData: Quote = {
        id: quoteSnap.id,
        clientName: data.clientName || 'N/A',
        description: data.description || '',
        total: typeof data.total === 'number' ? data.total : 0, // Ensure total is number
        status: data.status && ['draft', 'sent', 'accepted', 'rejected'].includes(data.status) ? data.status : 'draft', // Validate status
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(), // Handle Timestamp conversion
        items: data.items || [], // Include items if they exist
        // Include new fields, providing defaults if they might be missing from older documents
        clientApproval: data.clientApproval ? {
            status: data.clientApproval.status && ['pending', 'approved', 'rejected'].includes(data.clientApproval.status) ? data.clientApproval.status : 'pending',
            approvedAt: approvedAtDate, // Use the converted Date object
            clientName: data.clientApproval.clientName || '',
            clientComment: data.clientApproval.clientComment || null,
            clientSignatureUrl: data.clientApproval.clientSignatureUrl || null,
        } : { // Default structure if clientApproval doesn't exist
            status: 'pending',
            approvedAt: null,
            clientName: '',
            clientComment: null,
            clientSignatureUrl: null,
        },
        publicToken: data.publicToken || undefined, // Use undefined if missing
      };
      return quoteData;
    } else {
      console.log(`No quote document found at path: ${quoteRef.path}`);
      return null;
    }
  } catch (error) {
    console.error(`Error getting quote ${quoteId} for user ${user.uid}:`, error);
    return null;
  }
}


/**
 * Checks if a quote has been accepted by the client.
 * Uses the getQuote function to fetch the quote and check its status.
 *
 * @param quoteId The ID of the quote to check.
 * @returns A promise that resolves to true if the quote is accepted, false otherwise.
 */
export async function isQuoteAccepted(quoteId: string): Promise<boolean> {
   console.log(`Checking acceptance status for quote: ${quoteId}`);
   try {
     const quote = await getQuote(quoteId); // Relies on getQuote handling auth/db checks
     // Check both the overall status and the specific clientApproval status
     const accepted = quote?.status === 'accepted' || quote?.clientApproval?.status === 'approved';
     console.log(`Quote ${quoteId} acceptance status: ${accepted}`);
     return accepted;
   } catch (error) {
      console.error(`Error checking acceptance for quote ${quoteId}:`, error);
      return false; // Assume not accepted on error
   }
}
