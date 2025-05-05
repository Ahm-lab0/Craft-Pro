
"use client";

import { useState } from 'react';
import Link from 'next/link';
import { sendPasswordResetEmail } from 'firebase/auth';
// Import auth instance AND the initialization check function
import { auth, isFirebaseInitialized } from '@/lib/firebase/config';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { KeyRound, ArrowLeft, AlertTriangle } from 'lucide-react'; // Added AlertTriangle icon

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { toast } = useToast();

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    // --- Firebase Initialization Check ---
    if (!isFirebaseInitialized() || !auth) { // Check if initialized AND auth is defined
        const configError = "Firebase is not configured correctly. Cannot send reset email. Check .env.local and restart server. See README.";
        console.error("Forgot Password Error:", configError);
        setError(configError);
        toast({
            title: "Configuration Error",
            description: "Password reset service unavailable. Check console & README.",
            variant: "destructive",
            duration: 15000,
        });
        setLoading(false);
        return;
    }
    // --- End Firebase Initialization Check ---

    try {
      await sendPasswordResetEmail(auth, email);
      // For security, always show a success message even if the email doesn't exist
      const successMessage = `If an account exists for ${email}, you will receive password reset instructions shortly. Please check your inbox (and spam folder).`;
      setSuccess(successMessage);
      toast({
        title: "Password Reset Email Sent",
        description: successMessage,
         duration: 8000,
      });
      setEmail(''); // Clear email field on success

    } catch (err: any) {
      console.error("Password reset error:", err);
      let errorMessage = "Failed to send password reset email. Please try again.";
      // **Handle the specific API key error with detailed instructions**
      if (err.code === 'auth/invalid-api-key' || err.code?.includes('api-key-not-valid') || (err.message && err.message.toLowerCase().includes('api key not valid'))) {
        errorMessage = "Firebase Configuration Error: Invalid API Key. Please check your 'NEXT_PUBLIC_FIREBASE_API_KEY' in the '.env.local' file at the project root, ensure it's copied correctly from your Firebase project settings, and RESTART your Next.js development server (stop and run 'pnpm dev' again). See README troubleshooting.";
        console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted after changes.");
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === 'auth/user-not-found') {
        // Avoid confirming if the email exists for security. The success message is already displayed above.
        console.warn("User not found for password reset, but generic success message shown.");
         // No need to set error state here, success state handles it.
         setSuccess(`If an account exists for ${email}, you will receive password reset instructions shortly. Please check your inbox (and spam folder).`); // Still show success message
         setLoading(false); // Ensure loading stops
         setEmail(''); // Clear email field
         return; // Exit as success is already handled
      } else if (err.code === 'auth/missing-email') {
        errorMessage = "Please enter your email address.";
      } else if (err.code === 'auth/network-request-failed') {
        errorMessage = "Network error. Please check your internet connection.";
      } else if (err.code === 'auth/too-many-requests') {
          errorMessage = "Too many password reset requests. Please wait a while before trying again.";
      }

       setError(errorMessage);
       setSuccess(null); // Clear success message on error
       toast({
          title: "Password Reset Failed",
          description: errorMessage,
          variant: "destructive",
           duration: err.code?.includes('api-key-not-valid') ? 15000 : 5000 // Longer duration for config error
      });
    } finally {
       // Ensure loading is stopped unless success was set and we returned early
       if (error !== null || success === null) {
          setLoading(false);
       }
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-primary">Forgot Password</CardTitle>
          <CardDescription>Enter your email to receive a password reset link.</CardDescription>
        </CardHeader>
        <CardContent>
          {success && (
             <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded-md text-sm">
                 {success}
             </div>
           )}
          {error && (
               <div className="mb-4 p-3 bg-destructive/10 border border-destructive/30 text-destructive rounded-md text-sm flex items-start">
                    <AlertTriangle className="h-4 w-4 mr-2 flex-shrink-0 mt-0.5" />
                    <span className="font-semibold">{error}</span>
                </div>
           )}
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading || !!success} // Disable if loading or success message is shown
                aria-invalid={!!error}
                aria-describedby={error ? "reset-error" : undefined}
              />
            </div>
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={loading || !!success}>
              {loading ? 'Sending...' : <> <KeyRound className="mr-2 h-4 w-4" /> Send Reset Link </>}
            </Button>
          </form>
           {error && <div id="reset-error" className="sr-only">{error}</div>}
        </CardContent>
        <CardFooter className="text-center text-sm text-muted-foreground">
          <Link href="/login" className="flex items-center justify-center w-full text-primary hover:underline font-medium">
             <ArrowLeft className="mr-1 h-4 w-4"/> Back to Login
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}