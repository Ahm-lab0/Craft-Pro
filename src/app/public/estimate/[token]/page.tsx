
// app/public/estimate/[token]/page.tsx
import { getFirebaseAdminApp } from "@/lib/firebase/server"; // Use admin SDK for server-side fetches
import { getFirestore } from 'firebase-admin/firestore'; // Use admin Firestore
import { notFound } from "next/navigation";
import { ApprovalForm } from "./approval-form"; // Needs to be created
import type { Quote, EstimateItem } from '@/types/quote'; // Import types
import { Badge } from "@/components/ui/badge"; // Import Badge
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"; // Import Card

// Helper function to fetch estimate by token
async function getEstimateByToken(token: string): Promise<(Quote & { id: string }) | null> {
  try {
    const adminApp = getFirebaseAdminApp();
    const db = getFirestore(adminApp);

    // Query the 'estimates' collection group
    const estimatesRef = db.collectionGroup('estimates');
    const snapshot = await estimatesRef.where('publicToken', '==', token).limit(1).get();

    if (snapshot.empty) {
      console.log(`No estimate found with publicToken: ${token}`);
      return null;
    }

    const doc = snapshot.docs[0];
    const data = doc.data();

    // Find the user ID from the document path (users/{userId}/estimates/{estimateId})
    const userId = doc.ref.parent.parent?.id;
    if (!userId) {
        console.error(`Could not determine user ID for estimate ${doc.id}`);
        return null; // Cannot proceed without user context for the form
    }

    // Convert Firestore Timestamps if necessary
    let approvedAtDate: Date | null = null;
    if (data.clientApproval?.approvedAt?.toDate) {
        approvedAtDate = data.clientApproval.approvedAt.toDate();
    } else if (data.clientApproval?.approvedAt instanceof Date) {
        approvedAtDate = data.clientApproval.approvedAt;
    }

    const estimateData: Quote & { id: string } = {
        id: doc.id, // The estimate document ID
        clientName: data.clientName || 'N/A',
        description: data.description || '',
        total: typeof data.total === 'number' ? data.total : 0,
        status: data.status || 'draft',
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        items: data.items || [],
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
        // Include the user ID which is needed for the form submission path
        userId: userId,
    };

    return estimateData;

  } catch (error) {
    console.error(`Error fetching estimate by token ${token}:`, error);
    return null;
  }
}


export default async function PublicEstimatePage({ params }: { params: { token: string } }) {
  const estimate = await getEstimateByToken(params.token);

  if (!estimate) {
    return notFound(); // Return 404 if estimate not found or error occurred
  }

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
                     {estimate.clientApproval?.status === 'approved' && (
                         <Badge variant="default" className="text-lg px-4 py-2 w-full justify-center">
                             Estimate Approved on {estimate.clientApproval.approvedAt?.toLocaleDateString()}
                         </Badge>
                     )}
                      {estimate.clientApproval?.status === 'rejected' && (
                         <Badge variant="destructive" className="text-lg px-4 py-2 w-full justify-center">
                             Estimate Rejected on {estimate.clientApproval.approvedAt?.toLocaleDateString()}
                         </Badge>
                     )}
                     {/* Render ApprovalForm only if status is pending */}
                     {estimate.clientApproval?.status === 'pending' && (
                         <ApprovalForm
                             estimateId={estimate.id}
                             userId={estimate.userId} // Pass user ID needed for the update path
                             currentApproval={estimate.clientApproval}
                             publicToken={estimate.publicToken || params.token} // Pass token for validation
                         />
                     )}
                </div>
            </CardContent>
        </Card>
    </div>
  );
}

// Ensure the ApprovalForm component exists in the same directory or update the import path.
// Ensure Firestore rules allow unauthenticated reads based on the publicToken.
// Example Firestore Rule (adjust based on your structure):
/*
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow reading a specific estimate via token (unauthenticated)
    match /users/{userId}/estimates/{estimateId} {
      allow read: if resource.data.publicToken == request.query.token; // Example for query param? Or match path? Needs careful consideration.
                                                                    // A Cloud Function might be safer to mediate public access.
      // Existing rules for authenticated users
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    // ... other rules
  }
}
*/
// A safer approach might be an HTTP Cloud Function that takes the token, fetches the estimate,
// and returns the data, avoiding direct unauthenticated Firestore reads based on a token.
// The update would also likely go through a function or secured API route.
