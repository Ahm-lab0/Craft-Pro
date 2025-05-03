// app/public/estimate/[token]/page.tsx
import { getFirebaseAdminApp } from "@/lib/firebase/server"; // Use admin SDK for server-side fetches
import { getFirestore } from 'firebase-admin/firestore'; // Use admin Firestore
import { notFound } from "next/navigation";
import { EstimateApprovalForm } from "@/components/estimates/EstimateApprovalForm"; // Client component for interaction
import type { Quote, EstimateItem } from '@/types/quote'; // Import types
import { Badge } from "@/components/ui/badge"; // Import Badge
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"; // Import Card
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore'; // Import Admin Timestamp


// Helper function to fetch estimate by token using Admin SDK
async function getEstimateByToken(token: string): Promise<(Quote & { userId: string }) | null> {
  if (!token) return null;

  try {
    const adminApp = getFirebaseAdminApp(); // Ensures Admin SDK is initialized
    const db = getFirestore(adminApp);

    console.log(`[Server Fetch] Querying for estimate with publicToken: ${token}`);
    // Query the 'estimates' collection group across all users
    const estimatesRef = db.collectionGroup('estimates');
    const snapshot = await estimatesRef.where('publicToken', '==', token).limit(1).get();

    if (snapshot.empty) {
      console.log(`[Server Fetch] No estimate found with publicToken: ${token}`);
      return null;
    }

    const doc = snapshot.docs[0];
    const data = doc.data();
    console.log(`[Server Fetch] Found estimate doc ID: ${doc.id}, path: ${doc.ref.path}`);

    // Extract user ID from the document path (e.g., users/{userId}/estimates/{estimateId})
    const userId = doc.ref.parent.parent?.id;
    if (!userId) {
        console.error(`[Server Fetch] Could not determine user ID for estimate ${doc.id}`);
        return null; // Cannot proceed without user context for the form
    }
    console.log(`[Server Fetch] Determined userId: ${userId}`);

    // Convert Firestore Timestamps if necessary
    const convertTimestamp = (timestamp: any): Date | null => {
         if (!timestamp) return null;
         if (timestamp instanceof Date) return timestamp; // Already a Date
         if (timestamp instanceof AdminTimestamp) {
           return timestamp.toDate(); // Convert Admin Timestamp
         }
         // Add check for client-side Timestamp if needed, though less likely here
         if (typeof timestamp === 'object' && timestamp !== null && typeof timestamp.toDate === 'function') {
            return timestamp.toDate(); // Convert client-side Timestamp
         }
         console.warn("Unrecognized timestamp format:", timestamp);
         return null; // Invalid timestamp format
      };

    const approvedAtDate: Date | null = convertTimestamp(data.clientApproval?.approvedAt);
    const createdAtDate: Date = convertTimestamp(data.createdAt) || new Date();
    const lastRemindedAtDate: Date | null = convertTimestamp(data.lastRemindedAt);

     // Type assertion for items
     const items: EstimateItem[] = Array.isArray(data.items) ? data.items.map((item: any) => ({
        id: item.id || `item-${Math.random()}`, // Ensure ID exists
        type: item.type || 'UNKNOWN',
        description: item.description || 'N/A',
        quantity: typeof item.quantity === 'number' ? item.quantity : null,
        unitCost: typeof item.unitCost === 'number' ? item.unitCost : null,
        total: typeof item.total === 'number' ? item.total : null,
     })) : [];


    const estimateData: Quote & { userId: string } = {
        id: doc.id, // The estimate document ID
        userId: userId, // Pass user ID needed for the form submission path
        clientName: data.clientName || 'N/A',
        description: data.description || '',
        total: typeof data.total === 'number' ? data.total : 0,
        status: data.status || 'draft',
        createdAt: createdAtDate,
        items: items,
        clientApproval: data.clientApproval ? {
            status: data.clientApproval.status || 'pending',
            approvedAt: approvedAtDate,
            clientName: data.clientApproval.clientName || '',
            clientComment: data.clientApproval.clientComment || null,
            clientSignatureUrl: data.clientApproval.clientSignatureUrl || null,
        } : {
            status: 'pending', approvedAt: null, clientName: '', clientComment: null, clientSignatureUrl: null
        },
        publicToken: data.publicToken || token,
        // Handle new follow-up fields with defaults
        lastRemindedAt: lastRemindedAtDate,
        followUps: data.followUps && typeof data.followUps === 'object' ? {
             enabled: typeof data.followUps.enabled === 'boolean' ? data.followUps.enabled : true,
             intervalDays: typeof data.followUps.intervalDays === 'number' ? data.followUps.intervalDays : 3,
         } : {
             enabled: true, intervalDays: 3
         },
    };

    return estimateData;

  } catch (error) {
    console.error(`[Server Fetch] Error fetching estimate by token ${token}:`, error);
    return null; // Return null on error
  }
}


export default async function PublicEstimatePage({ params }: { params: { token: string } }) {
  const estimate = await getEstimateByToken(params.token);

  if (!estimate) {
    console.log(`PublicEstimatePage: Estimate not found for token: ${params.token}`);
    return notFound(); // Return 404 if estimate not found or error occurred
  }
  console.log(`PublicEstimatePage: Rendering estimate ID: ${estimate.id} for user: ${estimate.userId}`);

  // Helper to get badge variant based on status
  const getStatusBadgeVariant = (status?: Quote['clientApproval']['status']): "default" | "secondary" | "destructive" | "outline" => {
      switch (status) {
          case 'approved': return "default"; // Greenish/Primary
          case 'pending': return "secondary"; // Neutral
          case 'rejected': return "destructive"; // Red
          default: return "outline";
      }
  };


  return (
    // Add basic layout styling
    <div className="min-h-screen bg-secondary flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl shadow-lg">
             <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold text-primary">Estimate for Approval</CardTitle>
                <CardDescription>Please review the estimate details below.</CardDescription>
            </CardHeader>
             <CardContent className="space-y-6">
                {/* Estimate Details Section */}
                <div className="border rounded p-4 bg-background shadow-inner space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="font-semibold text-muted-foreground">Client:</span>
                        <span className="font-medium">{estimate.clientName}</span>
                    </div>
                     <div className="flex justify-between items-center">
                        <span className="font-semibold text-muted-foreground">Estimate ID:</span>
                        <span className="text-sm font-mono text-muted-foreground">{estimate.id}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="font-semibold text-muted-foreground">Description:</span>
                        <span className="text-sm text-right">{estimate.description}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="font-semibold text-muted-foreground">Created On:</span>
                        <span className="text-sm">{estimate.createdAt.toLocaleDateString()}</span>
                    </div>

                    {/* Item List */}
                    {estimate.items && estimate.items.length > 0 && (
                        <div className="mt-4 pt-3 border-t">
                        <h4 className="font-semibold mb-2 text-muted-foreground">Items:</h4>
                        <div className="space-y-1 text-sm">
                            {estimate.items.map((item: EstimateItem, idx: number) => (
                                <div key={item.id || idx} className="flex justify-between items-center border-b border-dashed last:border-b-0 py-1">
                                    <span className="flex-1 mr-2 truncate">{item.description}</span>
                                    <span className="w-24 text-right text-muted-foreground">
                                        {item.quantity ?? '-'} x ${item.unitCost?.toFixed(2) ?? '0.00'}
                                    </span>
                                    <span className="w-20 text-right font-medium">${item.total?.toFixed(2) ?? '0.00'}</span>
                                </div>
                            ))}
                        </div>
                        </div>
                    )}

                    {/* Grand Total */}
                    <div className="font-bold text-lg mt-4 pt-3 border-t text-right">
                        Total: ${estimate.total.toFixed(2)}
                    </div>
                </div>

                 {/* Approval Status / Form Section */}
                 <div className="border-t pt-6">
                     {/* Pass the necessary props to the client component */}
                     {/* Note: 'currentApproval' might be null/undefined initially */}
                     <EstimateApprovalForm
                         estimateId={estimate.id}
                         userId={estimate.userId} // Pass user ID needed for the update path
                         currentApproval={estimate.clientApproval} // Pass the whole approval object
                         publicToken={estimate.publicToken || params.token} // Pass token for validation
                     />
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
