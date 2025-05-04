
// src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
// Note: Firebase Admin SDK cannot be used directly in Edge Middleware.
// Authentication checks need to happen differently, usually client-side or in API routes/Server Components.

// Basic cookie check middleware (limited security without verification)
export function middleware(request: NextRequest) {
  // 1. Define protected routes/patterns explicitly
  const protectedPaths = ['/dashboard', '/estimates', '/settings', '/projects', '/clients', '/qr-generator', '/']; // Include root '/'
  const pathname = request.nextUrl.pathname;

  // Check if the current path starts with any of the protected paths
  const isProtectedRoute = protectedPaths.some(route => pathname === route || (route !== '/' && pathname.startsWith(route + '/')));

  // 2. Check for a session cookie (replace 'firebaseAuthCookie' with your actual cookie name if different)
  // WARNING: This check is INSECURE as it only checks for the *presence* of a cookie,
  // not its validity. A proper implementation requires server-side verification.
  const sessionCookie = request.cookies.get('firebaseAuthCookie'); // Example name, adjust if using custom cookie

  // 3. Redirect logic
  if (!sessionCookie && isProtectedRoute) {
    // If no session cookie and accessing a protected route, redirect to login
    console.log(`Middleware: No session cookie found for protected route ${pathname}. Redirecting to /login.`);
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirectedFrom', pathname); // Optional: pass redirect info
    return NextResponse.redirect(loginUrl);
  }

  // Allow logged-in users to visit login/signup, but AuthProvider/page logic should redirect them away if necessary.
  // No redirection *away* from login/signup in middleware.

  // Allow the request to proceed if none of the above conditions are met
  return NextResponse.next();
}

// 4. Configure middleware matcher
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - manifest.json (PWA manifest)
     * - sw.js (Service Worker)
     * - public paths (like /public/estimate/*, /terms-of-service, /privacy-policy)
     * - Authentication pages (/login, /signup, /forgot-password)
     *
     * The root '/' IS included implicitly by the pattern below unless excluded.
     * We want the root path to be checked by the middleware.
     */
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.json|sw.js|login|signup|forgot-password|terms-of-service|privacy-policy|public/).*)',
     // This pattern matches the root ('/') and all other paths not explicitly excluded.
     // It correctly excludes specific auth pages and the /public directory pattern.
  ],
};

// --- IMPORTANT NOTES ---
// - Edge Middleware Limitations: Middleware runs in a restricted environment. It cannot use Node.js APIs or Firebase Admin SDK directly.
// - Secure Authentication Check: The basic cookie check implemented here is NOT sufficient for production security. You MUST verify the session server-side (e.g., in Server Components, API routes, or by calling a verification endpoint from the middleware).
// - Role-Based Access Control (RBAC): Implementing RBAC securely in middleware usually requires calling a backend/API to verify the user's token and claims. For simpler cases, RBAC checks can be done within Server Components or API routes after authentication.
// - Cookie Name: Replace 'firebaseAuthCookie' with the actual name of the cookie you are using to store the session/token.
