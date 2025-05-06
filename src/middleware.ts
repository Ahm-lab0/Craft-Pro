// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from 'next/server';
// Remove Admin SDK imports as they don't work in Edge middleware
// import { getFirebaseAdminApp } from "@/lib/firebase/server";
// import { getAuth as getAdminAuth } from 'firebase-admin/auth';

export async function middleware(request: NextRequest) {
  try {
    if (request.nextUrl.pathname.includes(".")) return;
    const sessionCookie = request.cookies.get('session')?.value; // Example name, adjust if different

    // Define unprotected paths
    const unprotectedPaths = [
        '/login',
        '/signup',
        '/forgot-password',
        '/verify-email', // Add verify-email page
        '/terms-of-service',
        '/privacy-policy',
        '/public' // Allow access to public estimate pages
    ];
    const { pathname } = request.nextUrl;

    // Skip middleware for unprotected paths and static assets
    const isAsset = pathname.startsWith('/_next') ||
                    pathname.endsWith('.ico') ||
                    pathname.endsWith('.json') ||
                    pathname.endsWith('.js') ||
                    pathname.startsWith('/api'); // API routes handle their own auth

    const isUnprotected = unprotectedPaths.some(p => pathname.startsWith(p));

    if (isUnprotected || isAsset) {
      // Allow access without session check
      return NextResponse.next();
    }

    // --- Session Verification (Basic Cookie Check) ---
    // Reliable verification requires a backend call which is not ideal in middleware.
    // This basic check verifies if the cookie exists. AuthProvider handles actual state.
    if (!sessionCookie) {
      console.log(`Middleware: No session cookie for protected route ${pathname}. Redirecting to /login.`);
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirectedFrom', pathname); // Keep track of original path
      return NextResponse.redirect(loginUrl);
    }

    // --- Email Verification Check (Handled by AuthProvider) ---
    // The check for email verification should happen client-side within the AuthProvider
    // after the user state and claims are loaded. Middleware cannot reliably check this.

    // --- If basic cookie check passes ---
    // Allow the request to proceed. AuthProvider will handle detailed checks client-side.
    return NextResponse.next();
  } catch (error) {
    console.error("Middleware Error", error)
  }
}

// Update matcher to handle root path and exclude specific files/folders
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes handle their own auth)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - manifest.json (PWA manifest)
     * - sw.js (Service Worker)
     * Match all other paths, including the root ('/')
     */
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.json|sw.js).*)',
  ],
};
