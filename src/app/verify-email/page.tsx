// src/app/verify-email/page.tsx
'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { applyActionCode, checkActionCode, getAuth } from 'firebase/auth';
import { auth, isFirebaseInitialized } from '@/lib/firebase/config';
import { Loader2, MailCheck, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const oobCode = searchParams.get('oobCode');
  const mode = searchParams.get('mode'); // Usually 'verifyEmail'

  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'invalid'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!isFirebaseInitialized() || !auth) {
        setErrorMsg("Firebase configuration error. Cannot verify email.");
        setStatus('error');
        return;
      }

      if (!oobCode || mode !== 'verifyEmail') {
        setErrorMsg('Invalid or missing verification code/mode.');
        setStatus('invalid');
        return;
      }

      try {
        // Optional: Check the action code info first (can sometimes prevent applying expired codes)
        // await checkActionCode(auth, oobCode);

        // Apply the action code
        await applyActionCode(auth, oobCode);
        setStatus('success');
        toast({
          title: "Email Verified!",
          description: "Your email address has been successfully verified.",
        });

        // Important: Reload the user state to get the updated emailVerified status
        // This needs to happen *before* redirecting or checking auth state elsewhere
        const currentUser = auth.currentUser;
        if (currentUser) {
            console.log("Reloading user state after email verification...");
            await currentUser.reload();
            console.log("User state reloaded. Email verified status:", currentUser.emailVerified);
             // Optional: Force refresh auth context if needed, though reload should suffice
             // auth.currentUser?.getIdToken(true); // Force refresh token & claims
        }

        // Redirect after a short delay to allow state update and show success message
        setTimeout(() => {
          router.push('/'); // Redirect to dashboard or home
          auth.currentUser?.reload();
        }, 3000); // 3 second delay

      } catch (error: any) {
        console.error('Error verifying email:', error);
        let message = 'Failed to verify email. The link may be invalid or expired.';
        if (error.code === 'auth/invalid-action-code') {
          message = 'Invalid or expired verification link. Please request a new one if needed.';
        }
        setErrorMsg(message);
        setStatus('error');
        toast({
          title: "Verification Failed",
          description: message,
          variant: "destructive",
        });
      }
    };

    verifyEmail();
  }, [oobCode, mode, router, toast]);

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center space-y-2">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Verifying your email...</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="text-center space-y-2">
        <MailCheck className="h-12 w-12 mx-auto text-green-500" />
        <p className="text-lg font-semibold text-green-600">Email Verified Successfully!</p>
        <p className="text-muted-foreground">You will be redirected shortly...</p>
      </div>
    );
  }

  if (status === 'error' || status === 'invalid') {
    return (
       <div className="text-center space-y-2">
        <AlertTriangle className="h-12 w-12 mx-auto text-destructive" />
        <p className="text-lg font-semibold text-destructive">Verification Failed</p>
        <p className="text-muted-foreground">{errorMsg}</p>
      </div>
    );
  }

  return null; // Should not be reached
}


export default function VerifyEmailPage() {
  return (
     <div className="flex items-center justify-center min-h-screen bg-secondary p-4">
       <Card className="w-full max-w-md shadow-lg">
         <CardHeader className="text-center">
           <CardTitle className="text-2xl font-bold text-primary">Verify Your Email</CardTitle>
           <CardDescription>Completing the email verification process...</CardDescription>
         </CardHeader>
         <CardContent>
           {/* Use Suspense to handle client-side data fetching from searchParams */}
           <Suspense fallback={
              <div className="flex flex-col items-center space-y-2">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-muted-foreground">Loading verification...</p>
              </div>
           }>
              <VerifyEmailContent />
           </Suspense>
         </CardContent>
         <CardFooter className="text-center">
            <Link href="/login">
                 <Button variant="link" className="text-sm text-primary hover:underline">
                    Back to Login
                 </Button>
            </Link>
         </CardFooter>
       </Card>
     </div>
  );
}
