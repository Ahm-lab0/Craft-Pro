"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Wifi, WifiOff } from "lucide-react"; // Import icons

export function OfflineStatus() {
  // Ensure initial state works correctly in SSR/build environments
  const [isOnline, setIsOnline] = useState(
    typeof window !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    // Guard against running this effect on the server
    if (typeof window === "undefined") {
      return;
    }

    const handleOnline = () => {
       console.log("Network status: Online");
       setIsOnline(true);
    }
    const handleOffline = () => {
        console.log("Network status: Offline");
        setIsOnline(false);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Set initial state again after mount to be sure
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Don't render anything server-side or if state is uncertain initially
  // (This helps avoid hydration mismatches)
  // A better approach might be to delay rendering until after mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
      setMounted(true);
  }, []);

  if (!mounted) {
      return null; // Or a placeholder skeleton
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Button
        variant={isOnline ? "default" : "destructive"}
        size="sm"
        className="shadow-lg flex items-center gap-1 pointer-events-none" // Make it non-interactive
        aria-live="polite" // Announce status changes
      >
        {isOnline ? (
           <>
             <Wifi className="h-4 w-4"/> Online
           </>
        ) : (
           <>
             <WifiOff className="h-4 w-4"/> Offline
           </>
        )}
      </Button>
    </div>
  );
}
