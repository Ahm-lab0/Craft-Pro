
// src/components/dashboard/dashboard-layout.tsx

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
import { LogOut, LayoutDashboard, FileText, QrCode, Settings, User, HelpCircle, MailWarning, RefreshCw, ShieldAlert, Loader2, PlusCircle, Users, FolderKanban, FolderIcon, AreaChart } from 'lucide-react'; // Added AreaChart
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert components
import { useToast } from "@/hooks/use-toast"; // Import useToast
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card"; // Ensure Card components are imported
import LanguageSwitcher from "@/components/language-switcher"; // Import LanguageSwitcher
import { useTranslation } from 'react-i18next'; // Import useTranslation hook
import { OfflineStatus } from "@/components/OfflineStatus"; // Import OfflineStatus
import { NotificationCenter } from "@/components/notifications"; // Import NotificationCenter


export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, emailVerified } = useAuthContext();
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useTranslation(); // Initialize translation hook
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
    if (!auth) {
      toast({ title: t('configErrorTitle'), description: t('configErrorDesc'), variant: "destructive" });
       // No need to push here, AuthProvider state change will trigger redirect if needed
       return;
    }
    try {
      await signOut(auth);
      // Redirect is handled by AuthProvider/Middleware on state change
      // router.push('/login');
      toast({ title: t('logout'), description: "You have been successfully logged out." }); // Simple logout message
    } catch (error) {
      console.error("Logout error:", error);
      toast({ title: "Logout Error", description: "Could not log you out. Please try again.", variant: "destructive" });
       // No need to push here
    }
  };

   const handleResendVerification = async () => {
    if (!auth) {
      toast({ title: t('configErrorTitle'), description: t('configErrorDesc'), variant: "destructive" });
      return;
    }
    if (!user) {
       toast({ title: t('errorTitle'), description: "User not found.", variant: "destructive" });
       return;
    }

    setResendingVerification(true);
     const actionCodeSettings = {
        url: `${window.location.origin}/login`,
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
          resendError = t('tooManyRequestsError');
       } else if (err.code === 'auth/invalid-api-key' || (err.message && err.message.includes('auth/api-key-not-valid'))) {
          resendError = t('invalidApiKeyError');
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
                         <Loader2 className="mr-2 h-6 w-6 animate-spin text-primary" /> {t('loadingDashboard')}
                     </CardTitle>
                     <CardDescription>{t('checkingAuth')}</CardDescription>
                 </CardHeader>
                 <CardContent>
                     <Skeleton className="h-4 w-3/4 mx-auto rounded-md" />
                 </CardContent>
            </Card>
          </SidebarInset>
          <OfflineStatus /> {/* Show status even while loading */}
        </SidebarProvider>
    );
  }


  // --- Handle Unauthenticated User ---
  // Removed explicit redirect: If !user, the component simply won't render the dashboard UI.
  // The middleware or AuthProvider should handle redirecting to /login before this point.
  if (!user) {
     // This state should ideally not be reached if middleware is working.
     // Render a minimal loading or null state while redirection occurs.
     return (
        <div className="flex items-center justify-center min-h-screen bg-secondary">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-3 text-muted-foreground">Loading...</p>
             <OfflineStatus />
        </div>
     );
  }


  // --- Handle Unverified Email ---
  if (!emailVerified) {
    // Keep the email verification prompt logic
    return (
        <div className="flex items-center justify-center min-h-screen bg-secondary p-4">
            <Card className="w-full max-w-lg shadow-lg">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold text-primary flex items-center justify-center">
                        <MailWarning className="mr-2 h-6 w-6 text-destructive" /> {t('emailVerificationRequired')}
                    </CardTitle>
                    <CardDescription>{t('emailNotVerified')}</CardDescription>
                </CardHeader>
                <CardContent className="text-center space-y-4">
                    <p className="text-muted-foreground"
                       dangerouslySetInnerHTML={{ __html: t('emailVerificationSent', { email: `<span class="font-medium text-foreground">${user.email}</span>` }) }}
                    />
                     <Alert variant="default">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>{t('notSeeingEmail')}</AlertTitle>
                        <AlertDescription>{t('resendVerificationPrompt')}</AlertDescription>
                    </Alert>
                </CardContent>
                <CardFooter className="flex flex-col sm:flex-row justify-center items-center gap-4">
                    <Button
                        onClick={handleResendVerification}
                        disabled={resendingVerification || !auth}
                        className="w-full sm:w-auto bg-accent hover:bg-accent/90 text-accent-foreground"
                    >
                        {resendingVerification ? (
                            <> <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> {t('resending')}...</>
                        ) : (
                            <> <RefreshCw className="mr-2 h-4 w-4" /> {t('resendVerificationButton')}</>
                        )}
                    </Button>
                    <Button
                        variant="outline"
                        onClick={handleLogout}
                        disabled={!auth}
                        className="w-full sm:w-auto"
                    >
                        <LogOut className="mr-2 h-4 w-4" /> {t('logout')}
                    </Button>
                </CardFooter>
            </Card>
             <OfflineStatus /> {/* Show status */}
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
            <span>{t('appName')}</span> {/* Use translation */}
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
                isActive={pathname === "/estimates"}
                 tooltip={t('estimates')} // Use translation for tooltip
              >
                <Link href="/estimates">
                  <FileText />
                  <span>{t('estimates')}</span> {/* Use translation */}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/estimates/new"}
                tooltip={t('newEstimate')} // Use translation for tooltip
              >
                <Link href="/estimates/new">
                  <PlusCircle />
                  <span>{t('newEstimate')}</span> {/* Use translation */}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             {/* Add Clients link */}
             <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith("/clients")} // Use startsWith for active state
                tooltip={'Clients'} // TODO: Add translation
              >
                <Link href="/clients">
                  <Users /> {/* Use Users icon */}
                  <span>Clients</span> {/* TODO: Add translation */}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             {/* Add Projects link */}
             <SidebarMenuItem>
                <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith("/projects")} // Use startsWith for active state
                    tooltip={'Projects'} // TODO: Add translation
                >
                    <Link href="/projects">
                    <FolderIcon className="h-4 w-4" /> {/* Changed to FolderIcon */}
                    <span>Projects</span> {/* TODO: Add translation */}
                    </Link>
                </SidebarMenuButton>
             </SidebarMenuItem>
              {/* Add Reports link */}
             <SidebarMenuItem>
                <SidebarMenuButton
                    asChild
                    isActive={pathname === "/dashboard"} // Keep dashboard for reports page
                    tooltip={'Reports'} // TODO: Add translation
                >
                    <Link href="/dashboard">
                    <AreaChart />
                    <span>Reports</span> {/* TODO: Add translation */}
                    </Link>
                </SidebarMenuButton>
             </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/qr-generator"}
                 tooltip={t('qrGenerator')} // Use translation for tooltip
              >
                <Link href="/qr-generator">
                  <QrCode />
                  <span>{t('qrGenerator')}</span> {/* Use translation */}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             {/* Add Settings link */}
             <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/settings"}
                tooltip={t('settings')} // Use translation for tooltip
              >
                <Link href="/settings">
                  <Settings /> {/* Use Settings icon */}
                  <span>{t('settings')}</span> {/* Use translation */}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-2 items-center flex flex-col gap-1"> {/* Added flex-col and gap */}
           <div className="flex items-center gap-2 p-2 rounded-md hover:bg-sidebar-accent w-full group-data-[collapsible=icon]:justify-center">
             <Avatar className="h-8 w-8">
               <AvatarImage src={user?.photoURL ?? undefined} alt={user?.displayName ?? user?.email ?? 'User'} />
              <AvatarFallback>{getInitials(user?.email)}</AvatarFallback>
             </Avatar>
            <div className="flex flex-col group-data-[collapsible=icon]:hidden">
               <span className="text-sm font-medium truncate">{user?.email}</span>
             </div>
           </div>
           {/* Place Notification Center Here */}
            <div className="group-data-[collapsible=icon]:hidden w-full px-1 mt-2">
                <NotificationCenter />
            </div>
           {/* Language Switcher inside the footer */}
           <div className="group-data-[collapsible=icon]:hidden w-full px-2 mt-2"> {/* Added padding */}
             <LanguageSwitcher />
           </div>
           {/* Legal Links */}
           <div className="text-xs text-muted-foreground group-data-[collapsible=icon]:hidden w-full text-center mt-2 space-x-2">
              {/* Placeholder link, add Privacy Policy later */}
              <Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link>
              <span>·</span>
              <Link href="/terms-of-service" className="hover:underline">Terms of Service</Link>
           </div>
           <Button variant="ghost" size="sm" className="w-full justify-start group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0 mt-auto" onClick={handleLogout} disabled={!auth}> {/* Added mt-auto */}
            <LogOut className="mr-2 h-4 w-4 group-data-[collapsible=icon]:mr-0" />
            <span className="group-data-[collapsible=icon]:hidden">{t('logout')}</span>
          </Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="p-6 bg-secondary">
        {/* Mobile header with trigger and language switcher */}
        <div className="flex justify-between items-center mb-4 md:hidden">
            <SidebarTrigger />
            <LanguageSwitcher />
        </div>
        {children}
      </SidebarInset>
      {/* Add the OfflineStatus indicator */}
      <OfflineStatus />
    </SidebarProvider>
  );
}
