
"use client";

import { useState } from 'react';
import Link from 'next/link';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase/config'; // Import potentially undefined auth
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

    // --- Firebase Auth Check ---
    if (!auth) {
        const configError = "Firebase Auth is not initialized. Check .env.local and restart your server. See README.";
        console.error("Firebase Auth is not initialized. Critical configuration error.");
        setError(configError);
        toast({
            title: "Configuration Error",
            description: "Firebase Auth service is unavailable. Check console & README.",
            variant: "destructive",
            duration: 10000,
        });
        setLoading(false);
        return;
    }
    // --- End Firebase Auth Check ---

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
      if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
        errorMessage = "Firebase Configuration Error: Invalid API Key. Check '.env.local', ensure 'NEXT_PUBLIC_FIREBASE_API_KEY' is correct, and RESTART your server. See README.";
        console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted.");
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === 'auth/user-not-found') {
        // Avoid confirming if the email exists for security. The success message is already displayed above.
        console.warn("User not found for password reset, but generic success message shown.");
         // No need to set error state here, success state handles it.
         setLoading(false); // Ensure loading stops
         return; // Exit as success is already handled
      } else if (err.code === 'auth/missing-email') {
        errorMessage = "Please enter your email address.";
      } else if (err.code === 'auth/network-request-failed') {
        errorMessage = "Network error. Please check your internet connection.";
      } else if (err.code === 'auth/too-many-requests') {
          errorMessage = "Too many password reset requests. Please wait a while before trying again.";
      }

       setError(errorMessage);
       toast({
          title: "Password Reset Failed",
          description: errorMessage,
          variant: "destructive",
           duration: err.code === 'auth/invalid-api-key' ? 15000 : 5000
      });
    } finally {
       // Loading is set to false unless handled by the user-not-found case which returns early
       if (error || !success) { // Ensure loading stops if there was an error or if success wasn't set (shouldn't happen due to above logic, but safe)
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
