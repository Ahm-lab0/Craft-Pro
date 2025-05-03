
// src/app/signup/page.tsx

"use client";

import { useState } from 'react';
import Link from 'next/link';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth'; // Import sendEmailVerification
// Import auth instance AND the initialization check function
import { auth, isFirebaseInitialized } from '@/lib/firebase/config';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from '@/components/ui/checkbox'; // Import Checkbox
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { UserPlus, AlertTriangle } from 'lucide-react'; // Add AlertTriangle icon

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false); // State for checkbox
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // --- Firebase Initialization Check ---
    if (!isFirebaseInitialized() || !auth) { // Check if initialized AND auth is defined
        const configError = "Firebase is not configured correctly. Cannot sign up. Check .env.local and restart server. See README.";
        console.error("Sign Up Error:", configError);
        setError(configError);
        toast({
            title: "Configuration Error",
            description: "Sign up service unavailable. Check console & README.",
            variant: "destructive",
            duration: 15000, // Make error visible longer
        });
        setLoading(false);
        return;
    }
    // --- End Firebase Initialization Check ---


    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
       toast({
        title: "Sign Up Failed",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      return;
    }

     if (password.length < 6) {
        setError("Password should be at least 6 characters long.");
        setLoading(false);
         toast({
            title: "Sign Up Failed",
            description: "Password should be at least 6 characters long.",
            variant: "destructive",
        });
        return;
    }

    // Check if terms are accepted
     if (!acceptedTerms) {
       setError("You must accept the Terms of Use to sign up.");
       setLoading(false);
       toast({
         title: "Sign Up Failed",
         description: "Please accept the Terms of Use.",
         variant: "destructive",
       });
       return;
     }


    try {
      // Attempt to create user ONLY if auth is initialized (checked above)
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log("User created successfully:", user.uid); // Log success

      // Send verification email
      await sendEmailVerification(user);
      console.log("Verification email sent to:", user.email);

      toast({
        title: "Sign Up Almost Complete!",
        description: (
            <div>
                <p>Your account has been created.</p>
                <p className="font-semibold mt-2">Please check your email ({email}) and click the verification link to activate your account before logging in.</p>
            </div>
        ),
        duration: 10000, // Keep toast longer
      });

      // Optionally, sign the user out until they verify
      // await signOut(auth);

      router.push('/login'); // Redirect to login page after successful sign up
    } catch (err: any) {
      console.error("Sign up error:", err);
      let errorMessage = "An unexpected error occurred. Please try again.";
       // **Handle the specific API key error with detailed instructions**
       if (err.code === 'auth/invalid-api-key' || err.code?.includes('api-key-not-valid') || (err.message && err.message.toLowerCase().includes('api key not valid'))) {
         errorMessage = "Firebase Configuration Error: Invalid API Key. Please check your 'NEXT_PUBLIC_FIREBASE_API_KEY' in the '.env.local' file at the project root, ensure it's copied correctly from your Firebase project settings, and RESTART your Next.js development server (stop and run 'pnpm dev' again). See README troubleshooting.";
         console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted after changes.");
      } else if (err.code === 'auth/email-already-in-use') {
        errorMessage = "This email address is already in use.";
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === 'auth/weak-password') {
        errorMessage = "Password is too weak. Please choose a stronger password (at least 6 characters).";
       } else if (err.code === 'auth/network-request-failed') {
          errorMessage = "Network error. Please check your internet connection.";
       } else if (err.code === 'auth/operation-not-allowed') {
         // This might happen if email/password sign-in is disabled in Firebase console
         errorMessage = "Email/password sign-up is currently disabled.";
         console.error("Ensure Email/Password sign-in provider is enabled in your Firebase project's Authentication settings.");
      }
      setError(errorMessage);
      toast({
        title: "Sign Up Failed",
        description: errorMessage,
        variant: "destructive",
        duration: err.code?.includes('api-key-not-valid') ? 15000 : 5000 // Longer duration for config error
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-primary">Create Account</CardTitle>
          <CardDescription>Enter your details to sign up for Craft Pro</CardDescription>
        </CardHeader>
        <CardContent>
           {/* Display error message prominently */}
           {error && (
             <div className="mb-4 p-3 bg-destructive/10 border border-destructive/30 text-destructive rounded-md text-sm flex items-start">
                <AlertTriangle className="h-4 w-4 mr-2 flex-shrink-0 mt-0.5" />
                <span className="font-semibold">{error}</span>
             </div>
           )}
          <form onSubmit={handleSignUp} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                aria-invalid={!!error} // Indicate error state for accessibility
                aria-describedby={error ? "signup-error" : undefined}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="•••••••• (min. 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                aria-invalid={!!error}
                aria-describedby={error ? "signup-error" : undefined}
              />
            </div>
             <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={loading}
                 aria-invalid={!!error}
                 aria-describedby={error ? "signup-error" : undefined}
              />
            </div>

            {/* Terms Acceptance Checkbox */}
            <div className="flex items-center space-x-2">
               <Checkbox
                id="terms"
                checked={acceptedTerms}
                onCheckedChange={(checked) => setAcceptedTerms(checked === true)} // Handle boolean state
                disabled={loading}
                aria-required="true" // Mark as required for accessibility
              />
              <Label
                htmlFor="terms"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                I accept the{' '}
                <Link href="/terms-of-service" target="_blank" className="underline text-primary hover:text-primary/80">
                  Terms of Use
                </Link>
              </Label>
            </div>

            <Button
              type="submit"
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              disabled={loading || !acceptedTerms} // Disable if loading OR terms not accepted
            >
              {loading ? 'Creating Account...' : <> <UserPlus className="mr-2 h-4 w-4" /> Sign Up</>}
            </Button>
          </form>
           {/* Add an ID to the error display for aria-describedby */}
          {error && <div id="signup-error" className="sr-only">{error}</div>}
        </CardContent>
        <CardFooter className="text-center text-sm text-muted-foreground">
          <p>Already have an account? <Link href="/login" className="text-primary hover:underline font-medium">Log in</Link></p>
        </CardFooter>
      </Card>
    </div>
  );
}

