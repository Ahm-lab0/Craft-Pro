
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
import { LogOut, LayoutDashboard, FileText, QrCode, Settings, User, HelpCircle, MailWarning, RefreshCw, ShieldAlert, Loader2 } from 'lucide-react'; // Add MailWarning, RefreshCw, ShieldAlert, Loader2
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert components
import { useToast } from "@/hooks/use-toast"; // Import useToast
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card"; // Ensure Card components are imported


export function DashboardLayout({ children }: { children: React.ReactNode }) {
  // --- Restore Real Authentication ---
  const { user, loading, emailVerified } = useAuthContext(); // Use real auth context
  // --- END Restore Real Authentication ---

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
       router.push('/login'); // Redirect anyway
       return;
    }
    try {
      await signOut(auth);
      router.push('/login'); // Redirect to login page after logout
      toast({ title: "Logged Out", description: "You have been successfully logged out." });
    } catch (error) {
      console.error("Logout error:", error);
      toast({ title: "Logout Error", description: "Could not log you out. Please try again.", variant: "destructive" });
       router.push('/login'); // Still redirect on error
    }
  };

   const handleResendVerification = async () => {
     // Check if auth is initialized before attempting to resend
    if (!auth) {
      toast({ title: "Configuration Error", description: "Auth service unavailable. Cannot resend verification.", variant: "destructive" });
      return;
    }
    if (!user) {
       toast({ title: "Error", description: "User not found.", variant: "destructive" });
       return;
    }

    setResendingVerification(true);
     // For resending, we often need an action code setting pointing back to the app
     const actionCodeSettings = {
        url: `${window.location.origin}/login`, // Or a dedicated verification landing page
        handleCodeInApp: true,
      };

    try {
       await sendEmailVerification(user, actionCodeSettings);
       toast({
          title: "Verification Email Resent",
          description: `Sent to ${user.email}. Please check your inbox (and spam folder).`,
       });
    } catch (err: any) {
      console.error("Resend verification error:", err);
      let resendError = "Could not resend verification email. Please try again later.";
       if (err.code === 'auth/too-many-requests') {
          resendError = "Too many requests to resend verification email. Please wait a while before trying again.";
       } else if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
          resendError = "Invalid Firebase configuration preventing email resend. Check .env.local and restart server.";
       }
      toast({ title: "Resend Failed", description: resendError, variant: "destructive" });
    } finally {
      setResendingVerification(false);
    }
  };

  // --- Handle Loading State ---
  if (loading) {
    return (
       <SidebarProvider>
        <Sidebar collapsible="icon" variant="sidebar" side="left" className="bg-sidebar">
             <SidebarHeader className="items-center justify-center group-data-[collapsible=icon]:justify-center p-2">
               <Skeleton className="h-8 w-36 rounded-md group-data-[collapsible=icon]:hidden" />
               <Skeleton className="h-8 w-8 rounded-full hidden group-data-[collapsible=icon]:block" />
             </SidebarHeader>
             <SidebarContent className="p-2 space-y-2">
                <Skeleton className="h-8 w-full rounded-md" />
                <Skeleton className="h-8 w-full rounded-md" />
                <Skeleton className="h-8 w-full rounded-md" />
             </SidebarContent>
             <SidebarFooter className="p-2 items-center">
                <Skeleton className="h-10 w-full rounded-md" />
                <Skeleton className="h-8 w-full rounded-md" />
             </SidebarFooter>
          </Sidebar>
          <SidebarInset className="p-6 bg-secondary flex items-center justify-center">
            <Card className="w-full max-w-md text-center">
                 <CardHeader>
                    <CardTitle className="flex justify-center items-center">
                         <Loader2 className="mr-2 h-6 w-6 animate-spin text-primary" /> Loading Dashboard...
                     </CardTitle>
                     <CardDescription>Checking authentication status.</CardDescription>
                 </CardHeader>
                 <CardContent>
                     <Skeleton className="h-4 w-3/4 mx-auto rounded-md" />
                 </CardContent>
            </Card>
          </SidebarInset>
        </SidebarProvider>
    );
  }

  // --- Handle Unauthenticated User ---
  if (!user) {
     // Redirect to login page if user is not authenticated
     // This check might be redundant if AuthProvider redirects, but good for clarity
     if (typeof window !== 'undefined') {
        router.push('/login');
     }
     // Render minimal content while redirecting
     return (
        <div className="flex items-center justify-center min-h-screen bg-secondary">
            <Card className="w-full max-w-md text-center">
                 <CardHeader>
                    <CardTitle className="flex justify-center items-center">
                         <ShieldAlert className="mr-2 h-6 w-6 text-destructive" /> Access Denied
                     </CardTitle>
                     <CardDescription>Redirecting to login...</CardDescription>
                 </CardHeader>
                 <CardContent>
                      <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                 </CardContent>
            </Card>
        </div>
     );
  }

  // --- Handle Unverified Email ---
  if (!emailVerified) {
    return (
        <div className="flex items-center justify-center min-h-screen bg-secondary p-4">
            <Card className="w-full max-w-lg shadow-lg">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold text-primary flex items-center justify-center">
                        <MailWarning className="mr-2 h-6 w-6 text-destructive" /> Email Verification Required
                    </CardTitle>
                    <CardDescription>Your email address needs to be verified to access the dashboard.</CardDescription>
                </CardHeader>
                <CardContent className="text-center space-y-4">
                    <p className="text-muted-foreground">
                        A verification email has been sent to <span className="font-medium text-foreground">{user.email}</span>.
                        Please check your inbox (and spam folder) and click the verification link.
                    </p>
                     <Alert variant="default">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Not seeing the email?</AlertTitle>
                        <AlertDescription>
                            If you haven't received the email after a few minutes, you can resend it.
                        </AlertDescription>
                    </Alert>
                </CardContent>
                <CardFooter className="flex flex-col sm:flex-row justify-center items-center gap-4">
                    <Button
                        onClick={handleResendVerification}
                        disabled={resendingVerification || !auth} // Disable if resending or auth not ready
                        className="w-full sm:w-auto bg-accent hover:bg-accent/90 text-accent-foreground"
                    >
                        {resendingVerification ? (
                            <> <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Resending...</>
                        ) : (
                            <> <RefreshCw className="mr-2 h-4 w-4" /> Resend Verification Email</>
                        )}
                    </Button>
                    <Button
                        variant="outline"
                        onClick={handleLogout}
                        disabled={!auth}
                        className="w-full sm:w-auto"
                    >
                        <LogOut className="mr-2 h-4 w-4" /> Logout
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
  }


  // --- Render regular dashboard if authenticated and verified ---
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
              {/* Display user avatar */}
               <AvatarImage src={user?.photoURL ?? undefined} alt={user?.displayName ?? user?.email ?? 'User'} />
              <AvatarFallback>{getInitials(user?.email)}</AvatarFallback>
             </Avatar>
            <div className="flex flex-col group-data-[collapsible=icon]:hidden">
               {/* Display user email */}
               <span className="text-sm font-medium truncate">{user?.email}</span>
               {/* Add user role if available */}
               {/* <span className="text-xs text-muted-foreground">Contractor</span> */}
             </div>
           </div>
           <Button variant="ghost" size="sm" className="w-full justify-start group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0" onClick={handleLogout} disabled={!auth}>
            <LogOut className="mr-2 h-4 w-4 group-data-[collapsible=icon]:mr-0" />
            <span className="group-data-[collapsible=icon]:hidden">Logout</span>
          </Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="p-6 bg-secondary">
        <div className="flex justify-end mb-4 md:hidden">
            <SidebarTrigger />
        </div>
        {/* Render the actual page content passed as children */}
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

