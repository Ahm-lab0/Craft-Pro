
"use client";

import { useState, useEffect } from 'react'; // Import useEffect
import Link from 'next/link'; // Import Link
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence, sendEmailVerification, signOut } from 'firebase/auth'; // Import persistence types and setPersistence
import { auth } from '@/lib/firebase/config'; // Import potentially undefined auth
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
// import { Checkbox } from "@/components/ui/checkbox"; // Remove Checkbox import
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation'; // Import useRouter
import { LogIn, MailWarning, RefreshCw, AlertTriangle, Fingerprint, Terminal } from 'lucide-react'; // Added AlertTriangle
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";


export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // const [keepLoggedIn, setKeepLoggedIn] = useState(false); // Remove state for checkbox
  const [loading, setLoading] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null); // Specific error for verification
  const { toast } = useToast();
  const router = useRouter(); // Initialize useRouter

  // Effect to set persistence on component mount
  useEffect(() => {
    if (auth) {
      setPersistence(auth, browserLocalPersistence)
        .then(() => {
          console.log("Firebase Auth persistence set to LOCAL.");
        })
        .catch((error) => {
          console.error("Error setting Firebase Auth persistence:", error);
          // Handle the error appropriately, maybe show a toast
          toast({
            title: "Persistence Error",
            description: "Could not set login persistence. You might be logged out after closing the browser.",
            variant: "destructive"
          });
        });
    }
  }, []); // Empty dependency array means this runs once on mount


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setVerificationError(null); // Reset verification error on new login attempt

    // --- Firebase Auth Check ---
    if (!auth) {
        const configError = "Firebase Auth is not initialized. Check .env.local and restart your server. See README.";
        console.error("Firebase Auth is not initialized. Critical configuration error.");
        setError(configError);
        toast({
            title: "Configuration Error",
            description: "Firebase Auth service unavailable. Check console & README.",
            variant: "destructive",
            duration: 10000,
        });
        setLoading(false);
        return;
    }
    // --- End Firebase Auth Check ---

    try {
      // Persistence is set via useEffect, no need to set it here anymore

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Check if email is verified
      if (!user.emailVerified) {
        await signOut(auth); // Sign out the user as they are not verified
        setVerificationError(`Your email (${user.email}) is not verified. Check your inbox/spam or resend.`);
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
       // **Handle the specific API key error with detailed instructions**
       if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
         errorMessage = "Firebase Configuration Error: Invalid API Key. Check '.env.local', ensure 'NEXT_PUBLIC_FIREBASE_API_KEY' is correct, and RESTART your server. See README.";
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
         duration: err.code === 'auth/invalid-api-key' ? 15000 : 5000 // Longer duration for config error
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
        setError(configError);
        setVerificationError(null);
        toast({ title: "Configuration Error", description: "Auth service not ready. Check console & README.", variant: "destructive", duration: 10000 });
        return;
      }
      // --- End Firebase Auth Check ---

     // Attempt to get the user potentially entered in the form, even if not logged in
     // This is less reliable than auth.currentUser but necessary if login failed due to verification
     const emailToVerify = email; // Use the email from the form state

     if (!emailToVerify) {
        setError("Please enter your email address first to resend the verification.");
        setVerificationError(null);
        toast({ title: "Email Needed", description: "Enter your email to resend verification.", variant: "destructive" });
        return;
     }

     // For resending, we often need an action code setting pointing back to the app
     const actionCodeSettings = {
        url: `${window.location.origin}/login`, // Or a dedicated verification landing page
        handleCodeInApp: true,
      };

    setResendingVerification(true);
    setError(null); // Clear general errors
    try {
       // We need a valid *user* object to call sendEmailVerification on.
       // A common pattern is to briefly sign the user in *again* just to get the user object,
       // send the email, then immediately sign them out. This requires the password.
       // Alternatively, if your backend manages users, it could trigger the resend.

       // Simpler approach for client-side only (requires user to attempt login first):
       // If the verificationError is set, we likely have the user object from the failed login attempt
       // BUT that object might be stale or incorrect if the user changed the email field.
       // Let's prompt the user to *log in again* if `auth.currentUser` isn't available.

       const currentUser = auth.currentUser; // Check if a user is somehow still lingering in auth state

        if (!currentUser || currentUser.email !== emailToVerify) {
           // If no current user matches the email, we can't use the simple sendEmailVerification(user).
           // We'll have to rely on the user trying to log in again, which handles the resend prompt
           // during the initial failed login. Forcing a re-login here is complex.
           // Show a message indicating they should try logging in.
           setError("Please attempt to log in first to enable email resend for this account.");
           setVerificationError(null); // Clear specific message
           toast({ title: "Login Required", description: "Attempt login to resend verification.", variant: "default" });
           setResendingVerification(false);
           return;
        }

        // If we have a matching currentUser (unlikely if login failed, but check anyway)
        await sendEmailVerification(currentUser, actionCodeSettings);
        setVerificationError("Verification email sent again. Please check your inbox (and spam folder).");
        toast({
            title: "Verification Email Resent",
            description: `Sent to ${emailToVerify}. Please check your inbox.`,
        });

    } catch (err: any) {
      console.error("Resend verification error:", err);
       let resendError = "Could not resend verification email. Please try again later.";
       if (err.code === 'auth/too-many-requests') {
          resendError = "Too many requests to resend verification email. Please wait a while before trying again.";
       } else if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
          resendError = "Invalid Firebase configuration preventing email resend. Check .env.local and restart server.";
          console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted.");
       } else if (err.code === 'auth/user-token-expired' || err.code === 'auth/invalid-user-token') {
          resendError = "Your session seems to have expired. Please try logging in again.";
       } else {
           // Fallback for other errors - maybe user doesn't exist for this email
           // Avoid confirming existence for security.
           resendError = "Could not resend verification email. Please ensure the email address is correct and try again.";
       }
       setError(resendError);
       setVerificationError(null); // Clear specific verification message
      toast({
        title: "Resend Failed",
        description: resendError,
        variant: "destructive",
         duration: err.code === 'auth/invalid-api-key' ? 15000 : 5000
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
                    disabled={resendingVerification || !email} // Disable if no email entered
                >
                  {resendingVerification ? <><RefreshCw className="mr-1 h-3 w-3 animate-spin" /> Resending...</> : "Resend verification email"}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* General Login Error */}
           {error && !verificationError && (
               <div className="mb-4 p-3 bg-destructive/10 border border-destructive/30 text-destructive rounded-md text-sm flex items-start">
                    <AlertTriangle className="h-4 w-4 mr-2 flex-shrink-0 mt-0.5" />
                    <span className="font-semibold">{error}</span>
                </div>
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
                 aria-invalid={!!error || !!verificationError}
                 aria-describedby={error ? "login-error" : verificationError ? "verification-error" : undefined}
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
                 aria-invalid={!!error}
                 aria-describedby={error ? "login-error" : undefined}
              />
            </div>
             {/* Remove "Keep me logged in" checkbox section */}
             <div className="flex items-center justify-end">
                {/* <div className="flex items-center space-x-2">
                    <Checkbox
                        id="keep-logged-in"
                        checked={keepLoggedIn}
                        onCheckedChange={(checked) => setKeepLoggedIn(Boolean(checked))}
                        disabled={loading || resendingVerification}
                    />
                    <Label htmlFor="keep-logged-in" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        Keep me logged in
                    </Label>
                </div> */}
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
            {/* Add IDs for aria-describedby */}
           {error && <div id="login-error" className="sr-only">{error}</div>}
           {verificationError && <div id="verification-error" className="sr-only">{verificationError}</div>}

           <Alert className="mt-6">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Feature Notes</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                <li><strong>Persistent Login:</strong> Login state is now remembered across browser sessions by default.</li>
                <li><strong>Biometric Login:</strong> Placeholder for future secure login with device fingerprint/face recognition (WebAuthn).</li>
                <li><strong>Email Verification:</strong> You must verify your email address after signing up by clicking the link sent to your inbox.</li>
                 <li><strong>Configuration:</strong> If you see 'API Key Invalid' errors, ensure your `.env.local` file is correct and you've restarted the development server (see README).</li>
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
