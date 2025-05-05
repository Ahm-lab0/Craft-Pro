// src/app/api/auth/[...nextauth]/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { getAuth } from 'firebase-admin/auth'; // Use Admin SDK
import { getFirebaseAdminApp } from "@/lib/firebase/server"; // Import server admin app initializer

/**
 * Handles Firebase Authentication action links (e.g., email verification).
 * Expects GET requests with 'mode' and 'oobCode' query parameters.
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const mode = searchParams.get('mode');
  const oobCode = searchParams.get('oobCode');

  const redirectBaseUrl = request.nextUrl.origin; // Get the base URL for redirects

  if (!mode || !oobCode) {
    console.error("Auth action handler: Missing 'mode' or 'oobCode'.");
    return NextResponse.redirect(`${redirectBaseUrl}/login?error=invalid_link`); // Redirect with error
  }

  try {
    // Ensure Firebase Admin SDK is initialized
    getFirebaseAdminApp(); // This will initialize if not already done, or return the existing app
    const adminAuth = getAuth(); // Get Admin Auth service

    switch (mode) {
      case 'verifyEmail':
        console.log(`Auth action handler: Verifying email with code: ${oobCode}`);
        await adminAuth.applyActionCode(oobCode);
        console.log("Auth action handler: Email verified successfully.");
        // Redirect to a dedicated success page or login with a success message
        return NextResponse.redirect(`${redirectBaseUrl}/login?verified=true`); // Redirect to login with success indicator

      case 'resetPassword':
        // Handle password reset links if needed
        console.log(`Auth action handler: Password reset request with code: ${oobCode}`);
        // You might redirect to a page where the user can enter a new password
        return NextResponse.redirect(`${redirectBaseUrl}/reset-password?oobCode=${oobCode}`);

      // Add other action modes as needed (e.g., 'recoverEmail')

      default:
        console.warn(`Auth action handler: Unhandled action mode: ${mode}`);
        return NextResponse.redirect(`${redirectBaseUrl}/login?error=unsupported_action`);
    }
  } catch (error: any) {
    console.error(`Auth action handler error (Mode: ${mode}):`, error);
    let redirectPath = '/login'; // Default redirect on error
    let errorCode = 'action_failed';

    // Handle specific Firebase errors
    if (error.code === 'auth/invalid-action-code') {
      errorCode = 'invalid_or_expired_link';
    } else if (error.code === 'auth/user-disabled') {
      errorCode = 'user_disabled';
    } else if (error.code === 'auth/user-not-found') {
      errorCode = 'user_not_found'; // Less likely for verifyEmail but possible
    }
    // Add more specific error codes as needed

    // Redirect to login or a specific error page
    return NextResponse.redirect(`${redirectPath}?error=${errorCode}`);
  }
}

// Note: POST handler might be needed for other NextAuth scenarios if integrating more fully,
// but for Firebase action links, GET is typically used.
// export async function POST(request: NextRequest) { ... }
