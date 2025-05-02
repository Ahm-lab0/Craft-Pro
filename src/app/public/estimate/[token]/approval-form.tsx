
'use client';

import { useState } from "react";
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from '@/components/ui/input'; // Import Input
import { Label } from '@/components/ui/label'; // Import Label
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import SignaturePad from '@/components/SignaturePad'; // Assuming this component exists
import { useToast } from '@/hooks/use-toast';
import type { Quote } from '@/types/quote';
import { Loader2, Check, X, AlertCircle } from 'lucide-react'; // Import AlertCircle
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { updateClientApproval } from '@/app/actions/estimateActions'; // Server action for updates
import { Timestamp } from 'firebase/firestore'; // Import Timestamp
import { db } from "@/lib/firebase/config"; // Import db from config
import { doc, updateDoc } from 'firebase/firestore'; // Import doc and updateDoc


interface ApprovalFormProps {
  estimateId: string;
  userId: string; // User ID needed for Firestore path
  currentApproval: Quote['clientApproval'];
  publicToken: string; // Token for validation on the server action
}

export function ApprovalForm({ estimateId, userId, currentApproval, publicToken }: ApprovalFormProps) {
  const [approvalStatus, setApprovalStatus] = useState<'approved' | 'rejected' | ''>('');
  const [clientName, setClientName] = useState('');
  const [clientComment, setClientComment] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { toast } = useToast();
  const router = useRouter(); // If needed for refresh/redirect

  const handleSignatureSave = (dataUrl: string) => {
    setSignatureDataUrl(dataUrl);
    console.log("Signature captured.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!approvalStatus) {
      setError('Please select "Approve" or "Reject".');
      return;
    }
    if (!clientName.trim()) {
      setError('Please enter your name.');
      return;
    }
     if (approvalStatus === 'approved' && !signatureDataUrl) {
       // TODO: Make signature optional based on project requirements
       // setError('Signature is required for approval.');
       // return;
       console.warn("Signature not provided for approval (optional).");
    }

    setIsLoading(true);

    try {
        // Use the Server Action instead of direct Firestore update from client
        const result = await updateClientApproval({
            userId, // Need userId to construct the path in the server action
            estimateId,
            publicToken,
            approvalData: {
                status: approvalStatus,
                clientName: clientName.trim(),
                clientComment: clientComment.trim() || null,
                // Only send signature if approved
                clientSignatureUrl: approvalStatus === 'approved' ? signatureDataUrl : null,
            },
        });

        if (result.success) {
            setSuccess(`Estimate successfully ${approvalStatus}! Thank you.`);
            toast({ title: 'Success', description: `Estimate ${approvalStatus}.` });
            // Optionally disable form or refresh page after success
            router.refresh(); // Refresh server component data
        } else {
            throw new Error(result.error || 'Failed to update estimate status.');
        }

    } catch (err: any) {
        console.error("Error submitting approval:", err);
        setError(err.message || 'An unexpected error occurred. Please try again.');
        toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  // Check the initial status passed from the parent server component
  // Ensure currentApproval.approvedAt is handled correctly (Date object)
  const approvedDateStr = currentApproval?.approvedAt instanceof Date
     ? currentApproval.approvedAt.toLocaleDateString()
     : currentApproval?.approvedAt?.toDate // Try converting from Timestamp if needed
        ? currentApproval.approvedAt.toDate().toLocaleDateString()
        : 'N/A';


  if (currentApproval?.status === 'approved') {
     return (
         <Alert variant="default" className="bg-green-50 border-green-200 text-green-800">
             <Check className="h-4 w-4" />
             <AlertTitle>Estimate Approved</AlertTitle>
             <AlertDescription>
                This estimate was approved on {approvedDateStr} by {currentApproval.clientName || 'Client'}. Thank you!
             </AlertDescription>
         </Alert>
     );
  }
  if (currentApproval?.status === 'rejected') {
      return (
         <Alert variant="destructive">
             <X className="h-4 w-4"/>
             <AlertTitle>Estimate Rejected</AlertTitle>
              <AlertDescription>
                This estimate was rejected{approvedDateStr !== 'N/A' ? ` on ${approvedDateStr}` : ''} by {currentApproval.clientName || 'Client'}.
              </AlertDescription>
         </Alert>
     );
  }

  // If successfully submitted, show success message and hide form
  if (success) {
     return (
         <Alert variant="default" className="bg-green-50 border-green-200 text-green-800">
             <Check className="h-4 w-4" />
             <AlertTitle>Submission Successful</AlertTitle>
             <AlertDescription>{success}</AlertDescription>
         </Alert>
     );
  }


  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-background p-6 border rounded-lg shadow-md">
        <h2 className="text-xl font-semibold text-center text-primary">Submit Your Decision</h2>

      {error && (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4"/>
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Approval Status */}
      <RadioGroup
        value={approvalStatus}
        onValueChange={(value: 'approved' | 'rejected') => setApprovalStatus(value)}
        className="flex flex-col sm:flex-row gap-4 justify-center"
         disabled={isLoading}
      >
        <div className="flex items-center space-x-2 border rounded-md p-3 flex-1 justify-center hover:bg-secondary transition-colors cursor-pointer has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:checked]:border-primary">
          <RadioGroupItem value="approved" id="approve" />
          <Label htmlFor="approve" className="text-lg font-medium cursor-pointer">Approve</Label>
        </div>
        <div className="flex items-center space-x-2 border rounded-md p-3 flex-1 justify-center hover:bg-secondary transition-colors cursor-pointer has-[:checked]:bg-destructive has-[:checked]:text-destructive-foreground has-[:checked]:border-destructive">
          <RadioGroupItem value="rejected" id="reject" />
          <Label htmlFor="reject" className="text-lg font-medium cursor-pointer">Reject</Label>
        </div>
      </RadioGroup>

      {/* Client Name */}
       <div>
        <Label htmlFor="clientName">Your Name <span className="text-destructive">*</span></Label>
        <Input
          id="clientName"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          placeholder="Enter your full name"
          required
          disabled={isLoading}
          className="bg-input"
        />
      </div>

      {/* Comment (Optional) */}
      <div>
        <Label htmlFor="clientComment">Comment (Optional)</Label>
        <Textarea
          id="clientComment"
          value={clientComment}
          onChange={(e) => setClientComment(e.target.value)}
          placeholder="Add any comments here..."
          rows={3}
          disabled={isLoading}
           className="bg-input"
        />
      </div>

      {/* Signature (Required if Approved) */}
       {approvalStatus === 'approved' && (
        <div className="space-y-2">
           <Label>Signature {/* TODO: Add * if signature is mandatory */} </Label>
          <SignaturePad onSave={handleSignatureSave} width={400} height={150} />
           <p className="text-xs text-muted-foreground">Please sign above to confirm approval.</p>
        </div>
      )}

      {/* Submit Button */}
      <Button type="submit" className="w-full" disabled={isLoading || !approvalStatus || !clientName.trim()}>
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
          </>
        ) : (
          'Submit Decision'
        )}
      </Button>
    </form>
  );
}
