
'use server';

import { getFirebaseAdminApp } from "@/lib/firebase/server";
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache'; // To potentially refresh cached pages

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

    if (!userId || !estimateId || !publicToken || !approvalData || !approvalData.status || !approvalData.clientName) {
        return { success: false, error: 'Missing required approval information.' };
    }

    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);

        // 1. Fetch the estimate document
        const estimateRef = db.doc(`users/${userId}/estimates/${estimateId}`);
        const estimateSnap = await estimateRef.get();

        if (!estimateSnap.exists) {
            return { success: false, error: 'Estimate not found.' };
        }

        const estimateData = estimateSnap.data();

        // 2. Validate the public token
        if (estimateData?.publicToken !== publicToken) {
            console.warn(`Token mismatch for estimate ${estimateId}. Provided: ${publicToken}, Expected: ${estimateData?.publicToken}`);
            return { success: false, error: 'Invalid or expired link.' };
        }

        // 3. Check if already approved/rejected
        if (estimateData?.clientApproval?.status !== 'pending') {
             return { success: false, error: `Estimate has already been ${estimateData?.clientApproval?.status}.` };
        }

        // 4. Prepare update data
        const updatePayload: any = {
            'clientApproval.status': approvalData.status,
            'clientApproval.approvedAt': FieldValue.serverTimestamp(), // Use server timestamp
            'clientApproval.clientName': approvalData.clientName,
            'clientApproval.clientComment': approvalData.clientComment,
            // Update overall status if approved/rejected via this mechanism
            'status': approvalData.status, // e.g., set main status to 'accepted' or 'rejected'
        };

        // Handle signature upload if approved
        if (approvalData.status === 'approved' && approvalData.clientSignatureUrl) {
             console.warn("Signature upload to Storage is not yet implemented. Storing Data URL directly (not recommended for production).");
             // Placeholder: Store data URL directly. Replace with upload logic.
             updatePayload['clientApproval.clientSignatureUrl'] = approvalData.clientSignatureUrl;
            // Uncomment and use when upload function is ready:
            // const uploadedSignatureUrl = await uploadSignatureToStorage(approvalData.clientSignatureUrl, userId, estimateId);
            // if (uploadedSignatureUrl) {
            //     updatePayload['clientApproval.clientSignatureUrl'] = uploadedSignatureUrl;
            // } else {
            //     // Decide how to handle upload failure - maybe proceed without signature URL?
            //     console.error("Signature upload failed, proceeding without signature URL.");
            //     updatePayload['clientApproval.clientSignatureUrl'] = null; // Or keep previous value?
            // }
        } else {
             updatePayload['clientApproval.clientSignatureUrl'] = null; // Ensure it's null if not approved or no signature provided
        }


        // 5. Perform the update
        await estimateRef.update(updatePayload);

        console.log(`Client approval status updated for estimate ${estimateId} to ${approvalData.status}`);

        // 6. Revalidate the path if using ISR/SSR for the public page
        revalidatePath(`/public/estimate/${publicToken}`);
        // Also revalidate the main estimates page if needed
        revalidatePath(`/estimates`);

        return { success: true };

    } catch (error: any) {
        console.error(`Error updating client approval for estimate ${estimateId}:`, error);
        return { success: false, error: error.message || 'An internal server error occurred.' };
    }
}
