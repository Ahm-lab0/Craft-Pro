
"use client";

import { useState } from 'react';
import Link from 'next/link'; // Import Link
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth'; // Import persistence functions
import { auth } from '@/lib/firebase/config';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox"; // Import Checkbox
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation'; // Import useRouter
import { LogIn } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Terminal, Fingerprint } from "lucide-react"; // Added Fingerprint icon


export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(false); // State for checkbox
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const router = useRouter(); // Initialize useRouter

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // --- Firebase Auth Check ---
    if (!auth) {
        const configError = "Firebase Auth is not initialized. Please check your Firebase configuration in .env.local and restart the server.";
        console.error(configError);
        setError(configError);
        toast({
            title: "Configuration Error",
            description: "Firebase authentication service is not available.",
            variant: "destructive",
        });
        setLoading(false);
        return;
    }
    // --- End Firebase Auth Check ---

    try {
      // Set persistence based on checkbox state BEFORE signing in
      const persistence = keepLoggedIn ? browserLocalPersistence : browserSessionPersistence;
      await setPersistence(auth, persistence);

      await signInWithEmailAndPassword(auth, email, password);
      toast({
        title: "Login Successful",
        description: "Welcome back!",
      });
      router.push('/'); // Redirect to dashboard or home page after login
    } catch (err: any) {
      console.error("Login error:", err);
      let errorMessage = "An unexpected error occurred. Please try again.";
       // Check for the specific API key error first
       if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
         errorMessage = "Invalid Firebase API Key. Please check your .env.local configuration and restart the server.";
         console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted.");
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
          errorMessage = "Invalid email or password.";
      } else if (err.code === 'auth/too-many-requests') {
          errorMessage = "Too many login attempts. Please try again later.";
      } else if (err.code === 'auth/network-request-failed') {
          errorMessage = "Network error. Please check your internet connection.";
       }
       setError(errorMessage);
      toast({
        title: "Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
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
                disabled={loading}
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
                disabled={loading}
              />
            </div>
             <div className="flex items-center space-x-2">
              <Checkbox
                id="keep-logged-in"
                checked={keepLoggedIn}
                onCheckedChange={(checked) => setKeepLoggedIn(Boolean(checked))}
                disabled={loading}
              />
              <Label htmlFor="keep-logged-in" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Keep me logged in
              </Label>
            </div>
             {error && <p className="text-sm text-destructive">{error}</p>}
             <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={loading}>
              {loading ? 'Logging in...' : <> <LogIn className="mr-2 h-4 w-4" /> Login</>}
            </Button>
             {/* Placeholder Biometric Login Button */}
             <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleWebAuthnLogin}
                disabled={loading} // Disable if regular login is loading
              >
                <Fingerprint className="mr-2 h-4 w-4" /> Login with Biometrics
              </Button>
          </form>
           <Alert className="mt-6">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Feature Notes</AlertTitle>
            <AlertDescription>
              <p><strong>Keep me logged in:</strong> Uses local browser storage to remember your session across browser restarts.</p>
              <p className="mt-2"><strong>Biometric Login:</strong> This feature (using WebAuthn) allows secure login with your device's fingerprint or face recognition. It requires initial setup after password login and is currently a placeholder.</p>
            </AlertDescription>
          </Alert>
        </CardContent>
         <CardFooter className="flex flex-col items-center space-y-2 text-sm text-muted-foreground">
            <p>Don&apos;t have an account? <Link href="/signup" className="text-primary hover:underline font-medium">Sign up</Link></p>
          {/* Add links for password reset if needed */}
          {/* <p>Forgot password? <a href="#" className="text-primary hover:underline">Reset here</a></p> */}
        </CardFooter>
      </Card>
    </div>
  );
}
