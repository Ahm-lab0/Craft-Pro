// src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
// Note: Firebase Admin SDK cannot be used directly in Edge Middleware.
// Authentication checks need to happen differently, usually client-side or in API routes/Server Components.

// Basic cookie check middleware (limited security without verification)
export function middleware(request: NextRequest) {
  // 1. Define protected routes
  const protectedRoutes = ['/dashboard', '/estimates', '/settings', '/projects', '/clients', '/qr-generator']; // Add all routes requiring auth
  const publicRoutes = ['/login', '/signup', '/forgot-password', '/public', '/terms-of-service', '/privacy-policy']; // Add public routes

  const pathname = request.nextUrl.pathname;

  // 2. Check for a session cookie (replace 'session' with your actual cookie name if different)
  // WARNING: This check is INSECURE as it only checks for the *presence* of a cookie,
  // not its validity. A proper implementation requires server-side verification.
  const sessionCookie = request.cookies.get('firebaseAuthCookie'); // Example name, adjust if using custom cookie

  // 3. Redirect logic
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  // const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)); // Not currently used

  if (!sessionCookie && isProtectedRoute) {
    // If no session cookie and accessing a protected route, redirect to login
    console.log(`Middleware: No session cookie found for protected route ${pathname}. Redirecting to /login.`);
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirectedFrom', pathname); // Optional: pass redirect info
    return NextResponse.redirect(loginUrl);
  }

  // --- REMOVED: Redirect logged-in users away from login/signup ---
  // This block is removed to allow logged-in users to visit /login if they navigate there directly.
  // if (sessionCookie && (pathname === '/login' || pathname === '/signup')) {
  //    // If user has session cookie and tries to access login/signup, redirect to dashboard
  //    console.log(`Middleware: User with session cookie accessing ${pathname}. Redirecting to /dashboard.`);
  //    return NextResponse.redirect(new URL('/dashboard', request.url));
  // }


  // --- Advanced Role-Based Check (Requires Server-Side Verification - Cannot be done reliably in Edge Middleware) ---
  // The logic below is commented out because middleware runs at the edge and cannot easily verify
  // Firebase Auth tokens or custom claims without calling a backend function or API route.

  /*
  if (isProtectedRoute && sessionCookie) {
      // IDEA: Call an API route to verify the cookie/token and get claims
      // This adds latency but is more secure than just checking cookie presence.
      // Example:
      // const verifyResponse = await fetch(`${request.nextUrl.origin}/api/auth/verify`, {
      //   headers: { Cookie: `session=${sessionCookie.value}` }
      // });
      // if (verifyResponse.ok) {
      //   const { claims } = await verifyResponse.json();
      //   if (pathname.startsWith('/admin') && claims?.role !== 'admin') {
      //     console.log(`Middleware: Non-admin user accessing ${pathname}. Redirecting.`);
      //     return NextResponse.redirect(new URL('/dashboard', request.url));
      //   }
      // } else {
      //   // Invalid session, redirect to login
      //   console.log(`Middleware: Invalid session cookie for ${pathname}. Redirecting to /login.`);
      //   request.cookies.delete('session'); // Clear invalid cookie
      //   return NextResponse.redirect(new URL('/login', request.url));
      // }
  }
  */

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
     * - / (root path - typically public or redirects) - reconsider if root needs protection
     */
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.json|sw.js|$).*)', // Exclude root ('$') if it's public
     // Add specific protected routes if needed, e.g., '/dashboard/:path*'
  ],
};

// --- IMPORTANT NOTES ---
// - Edge Middleware Limitations: Middleware runs in a restricted environment. It cannot use Node.js APIs or Firebase Admin SDK directly.
// - Secure Authentication Check: The basic cookie check implemented here is NOT sufficient for production security. You MUST verify the session server-side (e.g., in Server Components, API routes, or by calling a verification endpoint from the middleware).
// - Role-Based Access Control (RBAC): Implementing RBAC securely in middleware usually requires calling a backend/API to verify the user's token and claims. The commented-out section shows this idea. For simpler cases, RBAC checks can be done within Server Components or API routes after authentication.
// - Cookie Name: Replace 'firebaseAuthCookie' with the actual name of the cookie you are using to store the session/token. Firebase Auth typically handles this automatically client-side, but server-side rendering might require custom cookie handling.
    
