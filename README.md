
# Firebase Studio - QuoteCraft Pro

This is a NextJS starter project for QuoteCraft Pro, generated in Firebase Studio.

## Getting Started

1.  **Install Dependencies:**
    ```bash
    pnpm install # Use pnpm as specified in package.json and workflows
    ```
    This installs Next.js, React, Firebase SDKs, Genkit, ShadCN UI, Tailwind CSS, and additional libraries like `crypto-js`, `jspdf`, `exceljs`, `file-saver`, `stripe`, `i18next`, `sharp`, and `firebase-admin`.

2.  **Set Up Environment Variables (CRUCIAL STEP!)**

    This application **requires** several environment variables for Firebase, Google AI (Genkit), Stripe, and data encryption. Missing or incorrect variables are the most common cause of errors.

    *   **Create `.env.local` file (for local development):** In the **root directory**, create a file named exactly `.env.local`.
    *   **Add Variables to `.env.local`:** Copy the values from your service configurations.

        ```dotenv
        # .env.local (FOR LOCAL DEVELOPMENT ONLY - Replace YOUR_... values)
        # DO NOT commit this file to Git!

        # === REQUIRED Firebase Client Variables (Must start with NEXT_PUBLIC_) ===
        # From Firebase project settings > General > Your apps > Web app config
        NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_FIREBASE_API_KEY
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_FIREBASE_AUTH_DOMAIN
        NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_FIREBASE_STORAGE_BUCKET
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_FIREBASE_MESSAGING_SENDER_ID
        NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_FIREBASE_APP_ID
        NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=YOUR_OPTIONAL_MEASUREMENT_ID # Optional

        # === REQUIRED Google AI / Genkit (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # Create API key in Google AI Studio or Google Cloud Console
        GOOGLE_AI_KEY=YOUR_GOOGLE_AI_API_KEY

        # === OPTIONAL OpenAI API Key (Server-side, NO 'NEXT_PUBLIC_' prefix) - For Voice Transcription (Whisper) ===
        # NOTE: The @genkit-ai/openai package currently cannot be installed (404 error).
        # Voice transcription functionality is DISABLED until this is resolved.
        # If the package becomes available, uncomment the related code and add your key here.
        # OPENAI_API_KEY=YOUR_OPENAI_API_KEY

        # === REQUIRED Stripe Integration (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # From Stripe Dashboard > Developers > API keys
        STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY
        # From Stripe Dashboard > Products > Your Product > Pricing (e.g., price_xxxx)
        STRIPE_PRICE_ID=YOUR_STRIPE_PRICE_ID

        # === REQUIRED App URL (Client-side, NEEDS 'NEXT_PUBLIC_') ===
        # Set to your development server URL locally, and production URL in deployment secrets
        # (e.g., Vercel URL like https://yourapp.vercel.app or Firebase Hosting URL)
        NEXT_PUBLIC_APP_URL=http://localhost:9002 # LOCAL DEV VALUE
        # For production (e.g., Vercel), set this in Vercel Environment Variables / GitHub Secrets

        # === REQUIRED Data Encryption Key (Client-side, NEEDS 'NEXT_PUBLIC_') ===
        # Generate a strong, random secret key (e.g., using a password manager or online tool)
        # IMPORTANT: Keep this key secure! Treat it like a password.
        NEXT_PUBLIC_ENCRYPTION_KEY=YOUR_STRONG_RANDOM_ENCRYPTION_KEY

        # === REQUIRED QR Link Encryption Secret (Client-side, NEEDS 'NEXT_PUBLIC_') ===
        # Generate another strong, random secret key
        NEXT_PUBLIC_QR_LINK_SECRET=YOUR_OTHER_STRONG_RANDOM_SECRET

        # === REQUIRED Firebase Admin SDK (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # For server-side operations like setting custom claims.
        # Option 1: Stringified JSON (Good for Vercel/Netlify env vars / GitHub Secrets)
        # Go to Firebase Project Settings > Service accounts > Generate new private key
        # Copy the *entire* content of the downloaded JSON file and paste it here as a single line,
        # ensuring quotes are properly escaped if necessary (or use Vercel's UI for multi-line).
        # FIREBASE_SERVICE_ACCOUNT='{"type": "service_account", "project_id": "...", ...}'
        # Option 2: Path to file (Good for local dev if you don't want the key in .env.local)
        # Place the downloaded JSON file (e.g., serviceAccountKey.json) in your project root
        # (MAKE SURE IT'S IN .gitignore!) and use this variable:
        # GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json
        ```
    *   **Save the file.**
    *   **✅ RESTART YOUR DEVELOPMENT SERVER (MANDATORY!):** Stop (`Ctrl+C`) and restart (`pnpm dev`) your development server. Next.js only reads `.env.local` on startup.

    **Important Security Notes & Production:**
    *   The `.env.local` file is in `.gitignore`. **NEVER commit this file or your secret keys to Git.**
    *   **For Production (Vercel/Firebase Hosting/GitHub Actions):** Use your hosting provider's environment variable management (e.g., Vercel Environment Variables, GitHub Secrets).
        *   **Crucially, set `NEXT_PUBLIC_APP_URL` to your actual production domain** (e.g., `https://your-app.vercel.app`).
        *   Store `FIREBASE_SERVICE_ACCOUNT` JSON securely in your hosting provider's secrets or environment variables (don't use the file path method in production).
        *   Store `GOOGLE_AI_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `NEXT_PUBLIC_ENCRYPTION_KEY`, and `NEXT_PUBLIC_QR_LINK_SECRET` as secrets/environment variables.
        *   If the OpenAI package issue is resolved, store `OPENAI_API_KEY` as a secret as well.
        *   Ensure the environment variables used in the GitHub Actions workflows (`deploy.yml`, `flutter-mobile.yml`) are configured as Secrets in your GitHub repository settings.
    *   `NEXT_PUBLIC_ENCRYPTION_KEY` and `NEXT_PUBLIC_QR_LINK_SECRET` are exposed client-side. While necessary for client-side encryption/decryption in this setup, be aware of the implications. For higher security, consider server-side encryption or user-derived keys.

3.  **Run the Development Server:**
    ```bash
    pnpm dev
    ```

4.  **Open the App:**
    Open [http://localhost:9002](http://localhost:9002) (or your configured port).

## Project Structure

*   `src/app/`: Next.js App Router pages and layouts.
    *   `api/`: API routes (e.g., Stripe webhook, voice-to-text).
*   `src/components/`: Reusable UI components.
    *   `ui/`: ShadCN UI components.
    *   `dashboard/`: Dashboard-specific layout components.
    *   `estimates/`: Estimate-related components.
*   `src/lib/`: Core logic and utilities.
    *   `ai/`: Genkit flows and AI-related logic.
        *   `flows/`: Specific Genkit flow implementations (image, text, voice - currently disabled).
    *   `firebase/`: Firebase configuration, admin setup, services.
    *   `storage/`: Local storage and encryption logic.
    *   `export/`: PDF and Excel export functions.
    *   `sync/`: Offline sync queue logic.
    *   `admin/`: Admin-related functions (e.g., role management).
    *   `validation/`: Zod schemas for data validation.
    *   `qr/`: QR code generation and link encryption logic.
    *   `utils.ts`: General utility functions.
*   `src/contexts/`: React context providers (e.g., AuthContext).
*   `src/hooks/`: Custom React hooks (e.g., useAuth, useToast, useMobile).
*   `src/types/`: TypeScript type definitions.
*   `src/locales/`: Translation files (en.json, es.json).
*   `src/i18n.ts`: i18next configuration.
*   `public/`: Static assets.
*   `tailwind.config.ts`: Tailwind CSS configuration.
*   `next.config.mjs`: Next.js configuration.
*   `.github/workflows/`: GitHub Actions workflows.
    *   `deploy.yml`: Deploys Next.js app to Firebase Hosting.
    *   `flutter-mobile.yml`: Builds Flutter app for Android/iOS.
*   `vercel.json`: Configuration for Vercel deployment.
*   `firebase.json`: Configuration for Firebase Hosting features (rewrites).
*   `genkit.config.ts`: Genkit configuration.

## Key Features Implemented

*   **Authentication:** Firebase Auth (Sign-up, Login, Password Reset, Email Verification, Session Persistence).
*   **Dashboard:** Protected layout with sidebar navigation.
*   **Estimates:** Fetching and displaying estimates from Firestore (user-specific).
*   **AI Estimate Processing:**
    *   Upload handwritten estimate images, extract line items using Genkit (OCR simulation + validation).
    *   **Voice input recording (UI):** Interface allows recording audio.
    *   **Voice transcription (DISABLED):** Backend transcription using OpenAI Whisper via Genkit is currently disabled due to `@genkit-ai/openai` package installation issues.
    *   Text-based extraction of line items from text input using Genkit.
*   **QR Code Generation:** Generate QR codes for client acceptance pages with encrypted link data.
*   **Styling:** ShadCN UI components and Tailwind CSS with a custom theme.
*   **Firebase Integration:** Firebase SDK (Auth, Firestore), Firebase Admin SDK (server-side role management).
*   **Genkit Integration:** AI flows for estimate processing (image, text). Voice flow is defined but non-functional due to package issues.
*   **Offline Persistence:** Firestore offline caching enabled.
*   **Local Encrypted Backup:** AES-256 encryption functions using `crypto-js`.
*   **PDF/Excel Export:** PDF generation (`jspdf`) and Excel export (`exceljs`) with formulas.
*   **Stripe Integration:** API route (`/api/create-stripe-checkout`) to initiate Stripe Checkout subscriptions.
*   **Multilingual Support:** Setup with `i18next` for English/Spanish.
*   **Admin Features:** Functions for setting user roles via Firebase Admin SDK.
*   **AI Preprocessing/Classification (Placeholders):** Placeholder functions using `sharp` for image preprocessing and basic text classification.
*   **Offline Task Queue:** Basic localStorage-based queue for sync tasks.
*   **Deployment:**
    *   GitHub Actions workflow for building and deploying Next.js to Firebase Hosting.
    *   Vercel configuration for Next.js frontend deployment.
    *   GitHub Actions workflow for building Flutter app (Android/iOS) artifacts.

## Troubleshooting

*   **`FirebaseError: Firebase: Error (auth/api-key-not-valid...`):**
    *   **99% Cause:** Incorrect `.env.local` setup.
    *   **MANDATORY CHECKLIST:**
        1.  **Restart Server:** Stop (`Ctrl+C`) and restart (`pnpm dev`) **FIRST**.
        2.  **File Name:** Is it *exactly* `.env.local`?
        3.  **Location:** Is it in the project **root**?
        4.  **`NEXT_PUBLIC_` Prefix:** Did you add `NEXT_PUBLIC_` to **ALL** Firebase *client-side* variables (`API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`)?
        5.  **Correct Values:** Are the values copied *exactly* from Firebase settings? Check `API_KEY` especially.
        6.  **Save:** Did you save `.env.local`?
        7.  **Restart Server AGAIN:** Yes, again.
    *   **Still failing?** See detailed logs in `src/lib/firebase/config.ts` (both terminal and browser console), clear `.next` cache, check Google Cloud Console API key restrictions and enabled APIs (Identity Platform).
*   **Firestore Permissions:** Ensure rules allow `users/{uid}/estimates` access for authenticated users.
*   **Email Verification:** Check spam, verify email address. Resend button might require login attempt first or entering the email.
*   **Stripe Errors:**
    *   Ensure `STRIPE_SECRET_KEY` and `STRIPE_PRICE_ID` are correct in your environment (local `.env.local` or production environment variables) and the server restarted.
    *   Check the Stripe Dashboard logs for specific API errors.
    *   Verify `NEXT_PUBLIC_APP_URL` is correct for redirects in your environment.
*   **Encryption Errors:** Ensure `NEXT_PUBLIC_ENCRYPTION_KEY` and `NEXT_PUBLIC_QR_LINK_SECRET` are set in your environment and the server restarted. Use strong keys.
*   **Admin SDK Errors:**
    *   Ensure `FIREBASE_SERVICE_ACCOUNT` (or `GOOGLE_APPLICATION_CREDENTIALS`) is correctly set up in your environment (server-side only). See `.env.local` example and production notes.
    *   For production (Vercel/Netlify/GitHub Actions), use the hosting provider's environment variable settings for the service account JSON.
*   **Genkit `GOOGLE_AI_KEY`:** Ensure `GOOGLE_AI_KEY` is set server-side in your environment and server restarted. Check *terminal* logs.
*   **Voice Transcription Errors (DISABLED):**
    *   The `@genkit-ai/openai` package required for Whisper transcription is currently unavailable via npm (`404 Not Found`). Voice input functionality is disabled.
    *   If the package becomes available, ensure `OPENAI_API_KEY` is set server-side and uncomment the related code in `genkit.config.ts`, `src/ai/ai-instance.ts`, `src/ai/flows/process-voice-estimate.ts`, and `src/app/api/voice-to-text/route.ts`.
*   **Dependency Issues:** If encountering errors after adding features, ensure all dependencies were installed (`pnpm install`). Check for conflicting peer dependencies (like `genkit` versions). Resolve any dependency conflicts reported by `pnpm install`.
*   **Build Errors:** Check the build logs in your CI/CD pipeline (GitHub Actions, Vercel) for specific errors related to TypeScript, missing dependencies, or environment variable issues during the build process.
