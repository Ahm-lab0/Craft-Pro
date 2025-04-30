
"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase/config";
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
import { LogOut, LayoutDashboard, FileText, QrCode, Settings, User, HelpCircle } from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthContext();
  const pathname = usePathname();
  const router = useRouter();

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
    try {
      await signOut(auth);
      router.push('/login'); // Redirect to login page after logout
    } catch (error) {
      console.error("Logout error:", error);
      // Handle logout error (e.g., show a toast notification)
    }
  };

  // Display loading state until auth is resolved
  if (loading) {
     return (
      <div className="flex h-screen w-full">
        <div className="w-64 border-r bg-secondary p-4 flex flex-col justify-between">
           <div>
            <Skeleton className="h-10 w-3/4 mb-6 rounded-md" />
            <Skeleton className="h-8 w-full mb-2 rounded-md" />
            <Skeleton className="h-8 w-full mb-2 rounded-md" />
            <Skeleton className="h-8 w-full mb-2 rounded-md" />
          </div>
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <div className="flex-1 p-6">
          <Skeleton className="h-32 w-full rounded-md" />
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
     // Use useEffect to avoid rendering during SSR check phase
    React.useEffect(() => {
      router.push('/login');
    }, [router]);
    return ( // Render minimal loading state during redirect
       <div className="flex items-center justify-center min-h-screen">
          <p>Redirecting to login...</p>
       </div>
    );
  }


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
           <Button variant="ghost" size="sm" className="w-full justify-start group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0" onClick={handleLogout}>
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

