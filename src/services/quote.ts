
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
      console.log(`Quote ${quoteId} found for user ${user.uid}. Data:`, data);
      return {
        id: quoteSnap.id,
        clientName: data.clientName || 'N/A',
        description: data.description || '',
        total: typeof data.total === 'number' ? data.total : 0, // Ensure total is number
        status: data.status && ['draft', 'sent', 'accepted', 'rejected'].includes(data.status) ? data.status : 'draft', // Validate status
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(), // Handle Timestamp conversion
      } as Quote;
    } else {
      console.log(`No quote document found at path: ${quoteRef.path}`);
      return null;
    }
  } catch (error) {
    console.error(`Error getting quote ${quoteId} for user ${user.uid}:`, error);
    // In a real app, handle this error more gracefully (e.g., show toast, log centrally)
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
     const accepted = quote?.status === 'accepted';
     console.log(`Quote ${quoteId} acceptance status: ${accepted}`);
     return accepted;
   } catch (error) {
      console.error(`Error checking acceptance for quote ${quoteId}:`, error);
      return false; // Assume not accepted on error
   }
}
