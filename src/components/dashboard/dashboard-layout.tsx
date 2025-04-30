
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
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card"; // Ensure Card components are imported

// --- DEVELOPMENT ONLY ---
// Mock user for bypassing login during development
const mockUser = {
  uid: 'mock-user-id',
  email: 'developer@example.com',
  emailVerified: true, // Assume email is verified for the mock user
  // Add other necessary user properties if needed by components
};
// --- END DEVELOPMENT ONLY ---

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  // --- DEVELOPMENT ONLY: Use mock user instead of real auth context ---
  // const { user, loading, emailVerified } = useAuthContext(); // Real auth context commented out
  const user = mockUser; // Use the mock user directly
  const loading = false; // Assume loading is finished
  const emailVerified = true; // Assume email is verified for the mock user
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
    // Use mock user for verification simulation in dev mode
    if (!mockUser) {
       toast({ title: "Dev Error", description: "Mock user not found.", variant: "destructive" });
       return;
    }

    setResendingVerification(true);
    try {
       // Simulate API call for verification resend
       await new Promise(resolve => setTimeout(resolve, 1000));
       toast({
          title: "Verification Email Resent (Simulated)",
          description: `Sent to ${mockUser.email}. Please check your inbox (and spam folder).`,
       });
    } catch (err: any) {
      // This catch block might not be reached in simulation but kept for structure
      console.error("Resend verification error simulation (should not happen):", err);
      let resendError = "Could not resend verification email (Simulated Error).";
      toast({ title: "Resend Failed", description: resendError, variant: "destructive" });
    } finally {
      setResendingVerification(false);
    }
  };


  // --- Render regular dashboard ---
  // REMOVED all conditional rendering based on auth/verification status.
  // The layout now directly renders the sidebar and content structure,
  // relying on the mockUser data above.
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
              {/* Display mock user avatar */}
              <AvatarFallback>{getInitials(user?.email)}</AvatarFallback>
             </Avatar>
            <div className="flex flex-col group-data-[collapsible=icon]:hidden">
               {/* Display mock user email */}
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
        {/* Render the actual page content passed as children */}
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
