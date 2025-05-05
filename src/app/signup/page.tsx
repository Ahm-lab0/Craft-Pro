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
import { z } from 'zod'; // Import Zod for validation
import { useForm } from "react-hook-form"; // Import react-hook-form
import { zodResolver } from "@hookform/resolvers/zod"; // Import resolver
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"; // Import Form components

// Define Zod schema for validation
const signupSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
  // Updated password validation
  password: z.string()
    .min(8, { message: "Password must be at least 8 characters long." })
    // Regex to require at least one special character
    .regex(/[@$!%*?&]/, { message: "Password must contain at least one special character (@$!%*?&)." }),
  confirmPassword: z.string(),
  acceptedTerms: z.boolean().refine(val => val === true, {
    message: "You must accept the Terms of Use to sign up."
  })
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"], // Attach error to confirmPassword field
});

// Infer the type from the schema
type SignupFormValues = z.infer<typeof signupSchema>;


export default function SignupPage() {
  // const [email, setEmail] = useState(''); // Managed by react-hook-form
  // const [password, setPassword] = useState(''); // Managed by react-hook-form
  // const [confirmPassword, setConfirmPassword] = useState(''); // Managed by react-hook-form
  // const [acceptedTerms, setAcceptedTerms] = useState(false); // Managed by react-hook-form
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null); // General error state
  const { toast } = useToast();
  const router = useRouter();

  // Initialize react-hook-form
  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      acceptedTerms: false,
    },
  });


  const handleSignUp = async (data: SignupFormValues) => {
    // Data is now validated by react-hook-form based on the schema
    const { email, password, acceptedTerms } = data;

    setLoading(true);
    setError(null);

    // --- Firebase Initialization Check ---
    if (!isFirebaseInitialized() || !auth) {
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

    // Zod validation already handled, including password match and terms acceptance

    try {
      // Attempt to create user ONLY if auth is initialized (checked above)
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log("User created successfully:", user.uid); // Log success

      // Send verification email
       // Set actionCodeSettings for email verification link
       const actionCodeSettings = {
         url: `${window.location.origin}/login?email=${encodeURIComponent(email)}`, // Redirect back to login after verification
         handleCodeInApp: true,
       };
      await sendEmailVerification(user, actionCodeSettings);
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
         errorMessage = "Firebase Configuration Error: Invalid API Key. Please check your 'NEXT_PUBLIC_FIREBASE_API_KEY' in the '.env.local' file at the project root, ensure it's copied correctly from your Firebase project settings, and RESTART your Next.js development server (pnpm dev). See README troubleshooting.";
         console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted after changes.");
       } else if (err.code === 'auth/email-already-in-use') {
        errorMessage = "This email address is already in use.";
        form.setError("email", { type: "manual", message: errorMessage }); // Set form error
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = "Please enter a valid email address.";
         form.setError("email", { type: "manual", message: errorMessage }); // Set form error
      } else if (err.code === 'auth/weak-password') {
        errorMessage = "Password is too weak. Please choose a stronger password (at least 8 characters including a special character).";
         form.setError("password", { type: "manual", message: errorMessage }); // Set form error
       } else if (err.code === 'auth/network-request-failed') {
          errorMessage = "Network error. Please check your internet connection.";
       } else if (err.code === 'auth/operation-not-allowed') {
         // This might happen if email/password sign-in is disabled in Firebase console
         errorMessage = "Email/password sign-up is currently disabled.";
         console.error("Ensure Email/Password sign-in provider is enabled in your Firebase project's Authentication settings.");
      }
      setError(errorMessage); // Set general error state as well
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
           {/* Display general error message prominently */}
           {error && !form.formState.isValid && ( // Show general error if form validation passed but backend failed
             <div className="mb-4 p-3 bg-destructive/10 border border-destructive/30 text-destructive rounded-md text-sm flex items-start">
                <AlertTriangle className="h-4 w-4 mr-2 flex-shrink-0 mt-0.5" />
                <span className="font-semibold">{error}</span>
             </div>
           )}

           <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSignUp)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="you@example.com"
                          {...field}
                          required
                          disabled={loading}
                           aria-invalid={!!form.formState.errors.email}
                           aria-describedby={form.formState.errors.email ? "email-error" : undefined}
                        />
                      </FormControl>
                      <FormMessage id="email-error" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          {...field}
                          required
                          disabled={loading}
                           aria-invalid={!!form.formState.errors.password}
                           aria-describedby={form.formState.errors.password ? "password-error" : "password-description"}
                        />
                      </FormControl>
                      {/* Updated description */}
                      <FormDescription id="password-description">
                        Use 8+ characters with at least one special character (@$!%*?&).
                      </FormDescription>
                      <FormMessage id="password-error" />
                    </FormItem>
                  )}
                />

                 <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm Password <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          {...field}
                          required
                          disabled={loading}
                           aria-invalid={!!form.formState.errors.confirmPassword}
                           aria-describedby={form.formState.errors.confirmPassword ? "confirm-password-error" : undefined}
                        />
                      </FormControl>
                      <FormMessage id="confirm-password-error" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="acceptedTerms"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={loading}
                          aria-required="true"
                           aria-invalid={!!form.formState.errors.acceptedTerms}
                           aria-describedby={form.formState.errors.acceptedTerms ? "terms-error" : undefined}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          I accept the{' '}
                          <Link href="/terms-of-service" target="_blank" className="underline text-primary hover:text-primary/80">
                            Terms of Use
                          </Link>
                        </FormLabel>
                         <FormMessage id="terms-error" />
                      </div>
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                  disabled={loading} // Disable button while loading
                >
                  {loading ? 'Creating Account...' : <> <UserPlus className="mr-2 h-4 w-4" /> Sign Up</>}
                </Button>
              </form>
            </Form>
        </CardContent>
        <CardFooter className="text-center text-sm text-muted-foreground">
          <p>Already have an account? <Link href="/login" className="text-primary hover:underline font-medium">Log in</Link></p>
        </CardFooter>
      </Card>
    </div>
  );
}
