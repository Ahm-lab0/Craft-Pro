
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
import { KeyRound, ArrowLeft } from 'lucide-react'; // Add KeyRound icon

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
    // Crucial check: Ensure Firebase Auth has been initialized correctly.
    if (!auth) {
        const configError = "Firebase Auth is not initialized. This is critical! Please check your Firebase configuration in .env.local (ensure all NEXT_PUBLIC_ variables are correct) and RESTART your development server.";
        console.error(configError);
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
      setSuccess(`Password reset email sent to ${email}. Please check your inbox (and spam folder).`);
      toast({
        title: "Password Reset Email Sent",
        description: `If an account exists for ${email}, you will receive password reset instructions.`,
      });
      setEmail(''); // Clear email field on success
    } catch (err: any) {
      console.error("Password reset error:", err);
      let errorMessage = "Failed to send password reset email. Please try again.";
      // Check for the specific API key error first
      if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
        errorMessage = "Invalid Firebase API Key configuration. Please check your .env.local file and restart the server. See README troubleshooting.";
        console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted.");
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === 'auth/user-not-found') {
        // Avoid confirming if the email exists for security reasons
        errorMessage = `If an account exists for ${email}, a reset link has been sent. Check your inbox/spam.`;
         // Still show success message to user, but log the actual error
        console.warn("User not found, but displaying generic success message for security.");
        setSuccess(errorMessage); // Show generic success to user
         setLoading(false); // Stop loading on user not found
         return; // Exit function after setting success message
      } else if (err.code === 'auth/missing-email') {
        errorMessage = "Please enter your email address.";
      } else if (err.code === 'auth/network-request-failed') {
        errorMessage = "Network error. Please check your internet connection.";
      }
      // Only set error state if it wasn't 'auth/user-not-found' (handled above)
       setError(errorMessage);
       toast({
          title: "Password Reset Failed",
          description: errorMessage,
          variant: "destructive",
      });
    } finally {
       // Ensure loading is set to false unless it was already handled by 'user-not-found' case
       if (!success) { // Don't reset loading if success was set (for user-not-found case)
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
          {success && <p className="mb-4 text-sm text-green-600 font-semibold">{success}</p>}
          {error && <p className="mb-4 text-sm text-destructive font-semibold">{error}</p>}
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
              />
            </div>
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={loading || !!success}>
              {loading ? 'Sending...' : <> <KeyRound className="mr-2 h-4 w-4" /> Send Reset Link </>}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="text-center text-sm text-muted-foreground">
          <Link href="/login" className="flex items-center text-primary hover:underline font-medium">
             <ArrowLeft className="mr-1 h-4 w-4"/> Back to Login
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
