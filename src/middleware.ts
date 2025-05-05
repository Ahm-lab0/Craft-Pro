// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from 'next/server';
import { getFirebaseAdminApp } from "@/lib/firebase/server"; // Use admin app initializer
import { getAuth as getAdminAuth } from 'firebase-admin/auth'; // Import admin auth

export async function middleware(request: NextRequest) {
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
  if (
    unprotectedPaths.some(p => pathname.startsWith(p)) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') || // Allow API routes (auth handled within them)
    pathname.endsWith('.ico') ||
    pathname.endsWith('.json') ||
    pathname.endsWith('.js')
  ) {
    return NextResponse.next();
  }

  // --- Session Verification (Server-Side) ---
  // This part is tricky in Edge middleware.
  // Direct Admin SDK usage is not possible.
  // Option 1: Call a separate API route for verification (adds latency).
  // Option 2: Use a JWT library if the cookie contains a verifiable JWT.
  // Option 3: Use a simpler cookie presence check (less secure, as implemented before).

  // For this example, we'll stick to the basic cookie presence check,
  // acknowledging its security limitations. A full solution needs backend verification.
  if (!sessionCookie) {
    console.log(`Middleware: No session cookie for protected route ${pathname}. Redirecting to /login.`);
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirectedFrom', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // --- Email Verification Check (Conceptual - Needs Backend Verification) ---
  // This check CANNOT reliably be done in Edge middleware without calling a backend service
  // to verify the token and check the email_verified claim.
  // The code below shows the INTENT but won't work as is in the Edge runtime.

  /*
  try {
    // **THIS WON'T WORK IN EDGE MIDDLEWARE**
    const adminApp = getFirebaseAdminApp(); // Cannot use Admin SDK here
    const decodedClaims = await getAdminAuth(adminApp).verifySessionCookie(sessionCookie, true); // Check revoked

    if (!decodedClaims.email_verified && !pathname.startsWith('/verify-email')) {
      console.log(`Middleware: User ${decodedClaims.uid} email not verified. Redirecting to /verify-email.`);
      const verifyUrl = new URL('/verify-email', request.url);
      return NextResponse.redirect(verifyUrl);
    }
  } catch (error) {
    console.error("Middleware: Session verification error (likely due to Edge limitations or invalid cookie):", error);
    // Clear invalid cookie?
    const loginUrl = new URL('/login', request.url);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete('session'); // Example name
    return response;
  }
  */

  // --- If basic cookie check passes (and backend verification is skipped/handled elsewhere) ---
  return NextResponse.next();
}

// Update matcher to include '/' unless specifically excluded
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes - handled internally)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - manifest.json (PWA manifest)
     * - sw.js (Service Worker)
     * - Specific unprotected paths (login, signup, etc.)
     * - Public paths (/public/*)
     *
     * Includes the root path '/' by default.
     */
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.json|sw.js|login|signup|forgot-password|verify-email|terms-of-service|privacy-policy|public/).*)',
  ],
};