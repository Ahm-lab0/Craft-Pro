
"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, sendEmailVerification } from "firebase/auth"; // Import sendEmailVerification
import { auth } from "@/lib/firebase/config"; // Import potentially undefined auth
import { useAuthContext } from "@/contexts/auth-context";
import {
  Sidebar,
  SidebarProvider,
  SidebarTrigger,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LogOut, LayoutDashboard, FileText, QrCode, Settings, User, HelpCircle, MailWarning, RefreshCw } from 'lucide-react'; // Add MailWarning, RefreshCw
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert components
import { useToast } from "@/hooks/use-toast"; // Import useToast

// --- DEVELOPMENT ONLY ---
// Mock user for bypassing login during development
const mockUser = {
  uid: 'mock-user-id',
  email: 'developer@example.com',
  emailVerified: true,
  // Add other necessary user properties if needed by components
};
// --- END DEVELOPMENT ONLY ---

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  // --- DEVELOPMENT ONLY: Use mock user instead of real auth context ---
  // const { user, loading, emailVerified } = useAuthContext();
  const user = mockUser;
  const loading = false; // Assume loading is finished
  const emailVerified = true; // Assume email is verified
  // --- END DEVELOPMENT ONLY ---

  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [resendingVerification, setResendingVerification] = React.useState(false);

   // Get initials for Avatar fallback
  const getInitials = (email: string | null | undefined) => {
    if (!email) return '??';
    const nameParts = email.split('@')[0].split('.');
    if (nameParts.length > 1) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
    }
    return email[0].toUpperCase();
  };

  const handleLogout = async () => {
    // Check if auth is initialized before attempting logout
    if (!auth) {
      toast({ title: "Configuration Error", description: "Auth service unavailable. Cannot logout.", variant: "destructive" });
       // In dev mode, just redirect
       router.push('/login');
       return;
    }
    try {
      await signOut(auth);
      router.push('/login'); // Redirect to login page after logout
      toast({ title: "Logged Out", description: "You have been successfully logged out." });
    } catch (error) {
      console.error("Logout error:", error);
      toast({ title: "Logout Error", description: "Could not log you out. Please try again.", variant: "destructive" });
       // In dev mode, still redirect on error
       router.push('/login');
    }
  };

   const handleResendVerification = async () => {
     // Check if auth is initialized before attempting to resend
    if (!auth) {
      toast({ title: "Configuration Error", description: "Auth service unavailable. Cannot resend verification.", variant: "destructive" });
      return;
    }
    // --- DEVELOPMENT ONLY: Use mock user for verification ---
    // if (!user) {
    //   toast({ title: "Error", description: "User not found.", variant: "destructive" });
    //   return;
    // }
    if (!mockUser) { // Check mock user in dev mode
       toast({ title: "Dev Error", description: "Mock user not found.", variant: "destructive" });
       return;
    }
    // --- END DEVELOPMENT ONLY ---

    setResendingVerification(true);
    try {
       // --- DEVELOPMENT ONLY: Use mock user logic ---
       // await sendEmailVerification(user);
       // Simulate API call
       await new Promise(resolve => setTimeout(resolve, 1000));
       toast({
          title: "Verification Email Resent (Simulated)",
          description: `Sent to ${mockUser.email}. Please check your inbox (and spam folder).`,
       });
       // --- END DEVELOPMENT ONLY ---
    } catch (err: any) {
      console.error("Resend verification error:", err);
      let resendError = "Could not resend verification email. Please try again later.";
      if (err.code === 'auth/too-many-requests') {
        resendError = "Too many requests to resend verification email. Please wait a while before trying again.";
      } else if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
          resendError = "Invalid Firebase configuration preventing email resend. Check .env.local and restart server.";
          console.error("Detailed Error: Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is correct and the server was restarted.");
       }
      toast({ title: "Resend Failed", description: resendError, variant: "destructive" });
    } finally {
      setResendingVerification(false);
    }
  };


  // Display loading state until auth is resolved - TEMPORARILY DISABLED
  // if (loading) {
  //    return (
  //     <div className="flex h-screen w-full">
  //       {/* Skeleton Sidebar */}
  //       <div className="w-64 border-r bg-secondary p-4 flex-col justify-between hidden md:flex">
  //          <div>
  //           <Skeleton className="h-10 w-3/4 mb-6 rounded-md" />
  //           <Skeleton className="h-8 w-full mb-2 rounded-md" />
  //           <Skeleton className="h-8 w-full mb-2 rounded-md" />
  //           <Skeleton className="h-8 w-full mb-2 rounded-md" />
  //         </div>
  //         <Skeleton className="h-10 w-full rounded-md" />
  //       </div>
  //        {/* Skeleton Main Content */}
  //       <div className="flex-1 p-6">
  //          <div className="flex justify-end mb-4 md:hidden">
  //             <Skeleton className="h-8 w-8 rounded-md" />
  //          </div>
  //          <Skeleton className="h-8 w-1/4 mb-6 rounded-md" />
  //          <Skeleton className="h-48 w-full rounded-md" />
  //       </div>
  //     </div>
  //   );
  // }

  // Redirect to login if not authenticated - TEMPORARILY DISABLED
  // if (!user) {
  //    // Use useEffect to avoid rendering during SSR check phase
  //   React.useEffect(() => {
  //     router.push('/login');
  //   }, [router]);
  //   return ( // Render minimal loading state during redirect
  //      <div className="flex items-center justify-center min-h-screen">
  //         <p>Redirecting to login...</p>
  //      </div>
  //   );
  // }

  // If user exists but email is not verified, show verification prompt - TEMPORARILY DISABLED
  // if (user && !emailVerified) {
  //   return (
  //      <div className="flex flex-col items-center justify-center min-h-screen bg-secondary p-6">
  //        <Card className="w-full max-w-md shadow-lg">
  //           <CardHeader>
  //               <CardTitle className="flex items-center text-xl text-destructive"> <MailWarning className="mr-2"/> Email Verification Required</CardTitle>
  //               <CardDescription>Your account is not fully active yet.</CardDescription>
  //           </CardHeader>
  //           <CardContent className="space-y-4">
  //               <p>Please check your email inbox (and spam folder) for the verification link sent to <strong>{user.email}</strong>.</p>
  //               <p>Click the link in the email to activate your account.</p>
  //                <Button
  //                   variant="outline"
  //                   className="w-full"
  //                   onClick={handleResendVerification}
  //                   disabled={resendingVerification || !auth} // Also disable if auth isn't ready
  //               >
  //                 {resendingVerification ? <><RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Resending...</> : <><RefreshCw className="mr-2 h-4 w-4"/> Resend Verification Email</>}
  //               </Button>
  //           </CardContent>
  //            <CardFooter className="flex justify-between">
  //                <Button variant="ghost" onClick={handleLogout} disabled={!auth}>Logout</Button>
  //               <Button variant="link" asChild>
  //                   <Link href="/login">Go to Login</Link>
  //               </Button>
  //            </CardFooter>
  //        </Card>
  //      </div>
  //   );
  // }


  // --- Render regular dashboard ---
  // Removed conditional rendering based on auth/verification status for development purposes
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" variant="sidebar" side="left">
        <SidebarHeader className="items-center justify-center group-data-[collapsible=icon]:justify-center">
           <Link href="/" className="flex items-center gap-2 font-semibold text-primary group-data-[collapsible=icon]:hidden">
            <FileText className="h-6 w-6" />
            <span>QuoteCraft Pro</span>
          </Link>
           <Link href="/" className="hidden items-center gap-2 font-semibold text-primary group-data-[collapsible=icon]:flex">
             <FileText className="h-6 w-6" />
           </Link>
        </SidebarHeader>
        <SidebarContent className="p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/"}
                tooltip="Dashboard"
              >
                <Link href="/">
                  <LayoutDashboard />
                  <span>Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/estimates"}
                 tooltip="Estimates"
              >
                <Link href="/estimates">
                  <FileText />
                  <span>Estimates</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/qr-generator"}
                 tooltip="QR Generator"
              >
                <Link href="/qr-generator">
                  <QrCode />
                  <span>QR Generator</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             {/* Add other menu items as needed */}
            {/* <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/settings"} tooltip="Settings">
                <Link href="/settings">
                  <Settings />
                  <span>Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem> */}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-2 items-center">
           <div className="flex items-center gap-2 p-2 rounded-md hover:bg-sidebar-accent w-full group-data-[collapsible=icon]:justify-center">
             <Avatar className="h-8 w-8">
              {/* Add user avatar logic if available */}
              <AvatarFallback>{getInitials(user?.email)}</AvatarFallback>
             </Avatar>
            <div className="flex flex-col group-data-[collapsible=icon]:hidden">
               <span className="text-sm font-medium truncate">{user?.email}</span>
               {/* Add user role if available */}
               {/* <span className="text-xs text-muted-foreground">Contractor</span> */}
             </div>
           </div>
           <Button variant="ghost" size="sm" className="w-full justify-start group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0" onClick={handleLogout} disabled={!auth && process.env.NODE_ENV !== 'development'}>
            <LogOut className="mr-2 h-4 w-4 group-data-[collapsible=icon]:mr-0" />
            <span className="group-data-[collapsible=icon]:hidden">Logout</span>
          </Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="p-6 bg-secondary">
        <div className="flex justify-end mb-4 md:hidden">
            <SidebarTrigger />
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

