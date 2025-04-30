
"use client";

import { useState } from 'react';
import Link from 'next/link';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth'; // Import sendEmailVerification
import { auth } from '@/lib/firebase/config'; // Import potentially undefined auth
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { UserPlus, MailCheck } from 'lucide-react'; // Add MailCheck icon

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // --- Firebase Auth Check ---
    // Crucial check: Ensure Firebase Auth has been initialized correctly.
    // This is the most common cause of 'auth/api-key-not-valid' errors.
    // It checks if the 'auth' object exported from config is valid.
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


    try {
      // Attempt to create user ONLY if auth is initialized (checked above)
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Send verification email
      await sendEmailVerification(user);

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
       // Check for the specific API key error first - this might still occur if the key is wrong but initialization didn't throw
      if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
         errorMessage = "Invalid Firebase API Key configuration. Please check your .env.local file and restart the server. See README troubleshooting.";
         console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted.");
      } else if (err.code === 'auth/email-already-in-use') {
        errorMessage = "This email address is already in use.";
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === 'auth/weak-password') {
        errorMessage = "Password is too weak. Please choose a stronger password.";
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
          <CardDescription>Enter your details to sign up for QuoteCraft Pro</CardDescription>
        </CardHeader>
        <CardContent>
           {/* Display error message prominently */}
           {error && <p className="mb-4 text-sm text-destructive font-semibold">{error}</p>}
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
              />
            </div>
            {/* Error moved above the form for better visibility */}
            <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={loading}>
              {loading ? 'Creating Account...' : <> <UserPlus className="mr-2 h-4 w-4" /> Sign Up</>}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="text-center text-sm text-muted-foreground">
          <p>Already have an account? <Link href="/login" className="text-primary hover:underline font-medium">Log in</Link></p>
        </CardFooter>
      </Card>
    </div>
  );
}
