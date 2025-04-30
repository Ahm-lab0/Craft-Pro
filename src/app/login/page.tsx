
"use client";

import { useState } from 'react';
import Link from 'next/link'; // Import Link
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence, sendEmailVerification, signOut } from 'firebase/auth'; // Import persistence, sendEmailVerification, signOut
import { auth } from '@/lib/firebase/config'; // Import potentially undefined auth
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox"; // Import Checkbox
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation'; // Import useRouter
import { LogIn, MailWarning, RefreshCw } from 'lucide-react'; // Add MailWarning, RefreshCw
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Terminal, Fingerprint } from "lucide-react"; // Added Fingerprint icon


export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(false); // State for checkbox
  const [loading, setLoading] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null); // Specific error for verification
  const { toast } = useToast();
  const router = useRouter(); // Initialize useRouter

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setVerificationError(null); // Reset verification error on new login attempt

    // --- Firebase Auth Check ---
    // Crucial check: Ensure Firebase Auth has been initialized correctly.
    // This is the most common cause of 'auth/api-key-not-valid' errors.
    if (!auth) {
        const configError = "Firebase Auth is not initialized. This is critical! Please check your Firebase configuration in .env.local (ensure all NEXT_PUBLIC_ variables are correct) and RESTART your development server.";
        console.error(configError);
        setError(configError);
        toast({
            title: "Configuration Error",
            description: "Firebase Auth service is unavailable. Check console & README.",
            variant: "destructive",
            duration: 10000, // Make error visible longer
        });
        setLoading(false);
        return;
    }
    // --- End Firebase Auth Check ---

    try {
      // Set persistence based on checkbox state BEFORE signing in
      const persistence = keepLoggedIn ? browserLocalPersistence : browserSessionPersistence;
      await setPersistence(auth, persistence);

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Check if email is verified
      if (!user.emailVerified) {
        await signOut(auth); // Sign out the user as they are not verified
        setVerificationError(`Your email address (${user.email}) is not verified. Please check your inbox or spam folder for the verification link.`);
        toast({
          title: "Email Not Verified",
          description: "Please verify your email address before logging in.",
          variant: "destructive",
        });
        setLoading(false);
        return; // Stop the login process
      }

      // Email is verified, proceed with successful login
      toast({
        title: "Login Successful",
        description: "Welcome back!",
      });
      router.push('/'); // Redirect to dashboard or home page after login

    } catch (err: any) {
      console.error("Login error:", err);
      let errorMessage = "An unexpected error occurred. Please try again.";
       // Check for the specific API key error first - this might still occur if the key is wrong but initialization didn't throw
       if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
         errorMessage = "Invalid Firebase API Key configuration. Please check your .env.local file and restart the server. See README troubleshooting.";
         console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted.");
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
          errorMessage = "Invalid email or password.";
      } else if (err.code === 'auth/too-many-requests') {
          errorMessage = "Too many login attempts. Please try again later.";
      } else if (err.code === 'auth/network-request-failed') {
          errorMessage = "Network error. Please check your internet connection.";
       } else if (err.code === 'auth/user-disabled') {
          errorMessage = "This user account has been disabled.";
       }
       setError(errorMessage);
       setVerificationError(null); // Clear verification error if a general login error occurs
      toast({
        title: "Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
      // --- Firebase Auth Check ---
      if (!auth) {
        const configError = "Firebase Auth is not initialized. Cannot resend verification. Check .env.local and restart server.";
        console.error(configError);
        setError(configError); // Show config error prominently
        setVerificationError(null); // Clear specific verification error
        toast({ title: "Configuration Error", description: "Auth service not ready. Check console & README.", variant: "destructive", duration: 10000 });
        return;
      }
      // --- End Firebase Auth Check ---

     // Need a valid, even if unverified, user reference to send email
     // Re-attempting login briefly *could* populate auth.currentUser if needed,
     // but that's complex. Simplest is to rely on the user object potentially
     // still available from the initial failed login attempt IF the user hasn't navigated away.
     // Let's use the *current* auth.currentUser, which might be null.
     const userToVerify = auth.currentUser;

     if (!userToVerify || !userToVerify.email) {
        // If no currentUser, we can't reliably resend without re-authentication.
        // Prompt the user to try logging in again first, which sets the context.
        setError("Please attempt to log in again first to resend the verification email for your account.");
        setVerificationError(null); // Clear specific verification error
        toast({ title: "Action Required", description: "Login needed to identify account.", variant: "destructive" });
        return;
      }

    setResendingVerification(true);
    setError(null); // Clear general errors
    try {
      await sendEmailVerification(userToVerify);
      setVerificationError("Verification email sent again. Please check your inbox (and spam folder)."); // Update message
      toast({
        title: "Verification Email Resent",
        description: `Sent to ${userToVerify.email}. Please check your inbox.`,
      });
    } catch (err: any) {
      console.error("Resend verification error:", err);
       let resendError = "Could not resend verification email. Please try again later.";
       if (err.code === 'auth/too-many-requests') {
          resendError = "Too many requests to resend verification email. Please wait a while before trying again.";
       } else if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
          resendError = "Invalid Firebase configuration preventing email resend. Check .env.local and restart server.";
          console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted.");
       }
       setError(resendError); // Show error as a general login error
       setVerificationError(null); // Clear specific verification message
      toast({
        title: "Resend Failed",
        description: resendError,
        variant: "destructive",
      });
    } finally {
      setResendingVerification(false);
    }
  };

    // Placeholder for future WebAuthn implementation
   const handleWebAuthnLogin = async () => {
    toast({
      title: "Feature Not Implemented",
      description: "Biometric login using WebAuthn is not yet available.",
      variant: "default",
    });
    // Actual WebAuthn logic would go here
    // Example:
    // try {
    //   const credential = await navigator.credentials.get({ publicKey: {...} });
    //   // Send credential to backend for verification
    // } catch (err) {
    //   console.error("WebAuthn login failed:", err);
    //   setError("Biometric login failed.");
    // }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-primary">QuoteCraft Pro</CardTitle>
          <CardDescription>Login to manage your estimates</CardDescription>
        </CardHeader>
        <CardContent>
           {/* Email Verification Error */}
          {verificationError && !loading && (
            <Alert variant="destructive" className="mb-4">
              <MailWarning className="h-4 w-4" />
              <AlertTitle>Email Verification Required</AlertTitle>
              <AlertDescription>
                {verificationError}
                <Button
                    variant="link"
                    className="p-0 h-auto text-destructive font-semibold ml-1 underline disabled:text-destructive/70 disabled:no-underline"
                    onClick={handleResendVerification}
                    disabled={resendingVerification}
                >
                  {resendingVerification ? <><RefreshCw className="mr-1 h-3 w-3 animate-spin" /> Resending...</> : "Resend verification email"}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* General Login Error */}
           {error && !verificationError && (
                <p className="mb-4 text-sm text-destructive font-semibold">{error}</p>
            )}


          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading || resendingVerification}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading || resendingVerification}
              />
            </div>
             <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="keep-logged-in"
                        checked={keepLoggedIn}
                        onCheckedChange={(checked) => setKeepLoggedIn(Boolean(checked))}
                        disabled={loading || resendingVerification}
                    />
                    <Label htmlFor="keep-logged-in" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        Keep me logged in
                    </Label>
                </div>
                <Link href="/forgot-password" className="text-sm text-primary hover:underline">Forgot password?</Link>
             </div>

             <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={loading || resendingVerification}>
              {loading ? 'Logging in...' : <> <LogIn className="mr-2 h-4 w-4" /> Login</>}
            </Button>
             {/* Placeholder Biometric Login Button */}
             <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleWebAuthnLogin}
                disabled={loading || resendingVerification} // Disable if regular login is loading
              >
                <Fingerprint className="mr-2 h-4 w-4" /> Login with Biometrics
              </Button>
          </form>
           <Alert className="mt-6">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Feature Notes</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                <li><strong>Keep me logged in:</strong> Uses local browser storage to remember your session across browser restarts. Uncheck for shared computers.</li>
                <li><strong>Biometric Login:</strong> Placeholder for future secure login with device fingerprint/face recognition (WebAuthn).</li>
                <li><strong>Email Verification:</strong> You must verify your email address after signing up by clicking the link sent to your inbox.</li>
              </ul>
            </AlertDescription>
          </Alert>
        </CardContent>
         <CardFooter className="flex flex-col items-center space-y-2 text-sm text-muted-foreground">
            <p>Don&apos;t have an account? <Link href="/signup" className="text-primary hover:underline font-medium">Sign up</Link></p>
        </CardFooter>
      </Card>
    </div>
  );
}
