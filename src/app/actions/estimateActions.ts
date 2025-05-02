
'use server';

import { getFirebaseAdminApp } from "@/lib/firebase/server";
import { getFirestore, FieldValue, Timestamp as AdminTimestamp } from 'firebase-admin/firestore'; // Use Admin Timestamp
import { revalidatePath } from 'next/cache'; // To potentially refresh cached pages
import { Quote } from "@/types/quote"; // Import Quote type for structure

interface UpdateApprovalInput {
    userId: string;
    estimateId: string;
    publicToken: string; // Token from the URL for validation
    approvalData: {
        status: 'approved' | 'rejected';
        clientName: string;
        clientComment: string | null;
        clientSignatureUrl: string | null; // Base64 data URI or null
    };
}

interface UpdateResult {
    success: boolean;
    error?: string;
}

// TODO: Implement signature image upload to Firebase Storage if storing URLs
// async function uploadSignatureToStorage(signatureDataUrl: string, userId: string, estimateId: string): Promise<string | null> {
//     if (!signatureDataUrl || !signatureDataUrl.startsWith('data:image/png;base64,')) return null;
//     const base64Data = signatureDataUrl.replace(/^data:image\/png;base64,/, "");
//     const buffer = Buffer.from(base64Data, 'base64');
//     const adminApp = getFirebaseAdminApp();
//     const bucket = admin.storage(adminApp).bucket(); // Ensure storageBucket is configured in server.ts
//     const filePath = `signatures/${userId}/${estimateId}/signature_${Date.now()}.png`;
//     const file = bucket.file(filePath);
//
//     try {
//         await file.save(buffer, {
//             metadata: { contentType: 'image/png' },
//             public: true, // Or set appropriate ACLs/signed URLs
//         });
//         // IMPORTANT: Ensure the bucket is configured for public access or use signed URLs
//         // This example assumes public access for simplicity, which might not be suitable for production.
//         const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;
//         console.log(`Signature uploaded to: ${publicUrl}`);
//         return publicUrl;
//     } catch (error) {
//         console.error("Error uploading signature:", error);
//         return null;
//     }
// }


export async function updateClientApproval(input: UpdateApprovalInput): Promise<UpdateResult> {
    const { userId, estimateId, publicToken, approvalData } = input;
     console.log(`[Server Action] updateClientApproval called for estimate ${estimateId}, user ${userId}`);

    if (!userId || !estimateId || !publicToken || !approvalData || !approvalData.status || !approvalData.clientName) {
        console.error("[Server Action] Missing required approval information.", input);
        return { success: false, error: 'Missing required approval information.' };
    }

    try {
        const adminApp = getFirebaseAdminApp(); // Ensure admin app is initialized
        const db = getFirestore(adminApp);

        // 1. Fetch the estimate document using the provided userId and estimateId
        const estimateRef = db.doc(`users/${userId}/estimates/${estimateId}`);
        console.log(`[Server Action] Fetching estimate from path: ${estimateRef.path}`);
        const estimateSnap = await estimateRef.get();

        if (!estimateSnap.exists) {
             console.error(`[Server Action] Estimate not found at path: ${estimateRef.path}`);
            return { success: false, error: 'Estimate not found.' };
        }

        const estimateData = estimateSnap.data() as Quote; // Cast to Quote type
        console.log("[Server Action] Estimate data found.");

        // 2. Validate the public token
        if (estimateData?.publicToken !== publicToken) {
            console.warn(`[Server Action] Token mismatch for estimate ${estimateId}. Provided: ${publicToken}, Expected: ${estimateData?.publicToken}`);
            return { success: false, error: 'Invalid or expired link.' };
        }
        console.log("[Server Action] Public token validated successfully.");

        // 3. Check if already approved/rejected (using clientApproval sub-object)
        // Allow updates only if status is 'pending'
        if (estimateData?.clientApproval?.status !== 'pending') {
             console.warn(`[Server Action] Estimate ${estimateId} already has status: ${estimateData?.clientApproval?.status}. Update aborted.`);
             return { success: false, error: `Estimate has already been ${estimateData?.clientApproval?.status}.` };
        }

        // 4. Prepare update data
        // Use dot notation to update specific fields within the clientApproval map
        const updatePayload: any = {
            'clientApproval.status': approvalData.status,
            // Use Firestore server timestamp for approval time
            'clientApproval.approvedAt': approvalData.status === 'approved' ? FieldValue.serverTimestamp() : null,
            'clientApproval.clientName': approvalData.clientName,
            'clientApproval.clientComment': approvalData.clientComment,
            // Update overall status based on approval status
            'status': approvalData.status === 'approved' ? 'accepted' : (approvalData.status === 'rejected' ? 'rejected' : estimateData?.status), // Update main status
        };

        // Handle signature upload/storage if approved and signature provided
        if (approvalData.status === 'approved' && approvalData.clientSignatureUrl) {
             console.warn("[Server Action] Signature upload to Storage is not yet implemented. Storing Data URL directly (not recommended for production).");
             // Placeholder: Store data URL directly. Replace with upload logic.
             updatePayload['clientApproval.clientSignatureUrl'] = approvalData.clientSignatureUrl;
            // Uncomment and use when upload function is ready:
            // const uploadedSignatureUrl = await uploadSignatureToStorage(approvalData.clientSignatureUrl, userId, estimateId);
            // if (uploadedSignatureUrl) {
            //     updatePayload['clientApproval.clientSignatureUrl'] = uploadedSignatureUrl;
            // } else {
            //     console.error("Signature upload failed, proceeding without signature URL.");
            //     updatePayload['clientApproval.clientSignatureUrl'] = null;
            // }
        } else {
             // Ensure signature URL is null if not approved or not provided
             updatePayload['clientApproval.clientSignatureUrl'] = null;
        }

        console.log(`[Server Action] Preparing to update estimate ${estimateId} with payload:`, updatePayload);

        // 5. Perform the update
        await estimateRef.update(updatePayload);

        console.log(`[Server Action] Client approval status updated successfully for estimate ${estimateId} to ${approvalData.status}`);

        // 6. Revalidate the path for the public page and potentially the estimates list
        // Use the actual token for the public path
        revalidatePath(`/public/estimate/${publicToken}`);
        revalidatePath(`/estimates`); // Revalidate the main estimates list for the user
        console.log(`[Server Action] Revalidated paths: /public/estimate/${publicToken} and /estimates`);

        return { success: true };

    } catch (error: any) {
        console.error(`[Server Action] Error updating client approval for estimate ${estimateId}:`, error);
        return { success: false, error: error.message || 'An internal server error occurred.' };
    }
}
