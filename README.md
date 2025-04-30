
# Firebase Studio - QuoteCraft Pro

This is a NextJS starter project for QuoteCraft Pro, generated in Firebase Studio.

## Getting Started

1.  **Install Dependencies:**
    ```bash
    npm install
    # or
    yarn install
    # or
    pnpm install
    ```
    This installs Next.js, React, Firebase SDKs, Genkit, ShadCN UI, Tailwind CSS, and additional libraries like `crypto-js`, `jspdf`, `exceljs`, `file-saver`, `stripe`, `i18next`, `sharp`, and `firebase-admin`.

2.  **Set Up Environment Variables (CRUCIAL STEP!)**

    This application **requires** several environment variables for Firebase, Google AI (Genkit), Stripe, and data encryption. Missing or incorrect variables are the most common cause of errors.

    *   **Create `.env.local` file:** In the **root directory**, create a file named exactly `.env.local`.
    *   **Add Variables to `.env.local`:** Copy the values from your service configurations.

        ```dotenv
        # .env.local (Replace YOUR_... values)

        # === REQUIRED Firebase Client Variables (Must start with NEXT_PUBLIC_) ===
        # From Firebase project settings > General > Your apps > Web app config
        NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_FIREBASE_API_KEY
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_FIREBASE_AUTH_DOMAIN
        NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_FIREBASE_STORAGE_BUCKET
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_FIREBASE_MESSAGING_SENDER_ID
        NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_FIREBASE_APP_ID
        # NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=YOUR_MEASUREMENT_ID # Optional

        # === REQUIRED Google AI / Genkit (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # Create API key in Google AI Studio or Google Cloud Console
        GOOGLE_AI_KEY=YOUR_GOOGLE_AI_API_KEY

        # === REQUIRED Stripe Integration (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # From Stripe Dashboard > Developers > API keys
        STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY
        # From Stripe Dashboard > Products > Your Product > Pricing (e.g., price_xxxx)
        STRIPE_PRICE_ID=YOUR_STRIPE_PRICE_ID

        # === REQUIRED App URL (Client-side, NEEDS 'NEXT_PUBLIC_') ===
        # Your app's base URL for redirects (dev: http://localhost:9002, prod: your domain)
        NEXT_PUBLIC_APP_URL=http://localhost:9002

        # === REQUIRED Data Encryption Key (Client-side, NEEDS 'NEXT_PUBLIC_') ===
        # Generate a strong, random secret key (e.g., using a password manager or online tool)
        # IMPORTANT: Keep this key secure! Treat it like a password.
        NEXT_PUBLIC_ENCRYPTION_KEY=YOUR_STRONG_RANDOM_ENCRYPTION_KEY

        # === REQUIRED Firebase Admin SDK (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # For server-side operations like setting custom claims.
        # Option 1: Stringified JSON (Good for Vercel/Netlify env vars)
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
    *   **✅ RESTART YOUR DEVELOPMENT SERVER (MANDATORY!):** Stop (`Ctrl+C`) and restart (`npm run dev`) your development server. Next.js only reads `.env.local` on startup.

    **Important Security Notes:**
    *   The `.env.local` file is in `.gitignore`. **NEVER commit this file or your secret keys to Git.**
    *   For production, use your hosting provider's environment variable management (e.g., Vercel Environment Variables, Netlify Build environment variables) instead of committing `.env.production` or similar. Store `FIREBASE_SERVICE_ACCOUNT` JSON securely there.
    *   `NEXT_PUBLIC_ENCRYPTION_KEY` is exposed client-side. While necessary for client-side encryption/decryption in this setup, be aware of the implications. For higher security, consider server-side encryption or user-derived keys.

3.  **Run the Development Server:**
    ```bash
    npm run dev
    # or
    yarn dev
    # or
    pnpm dev
    ```

4.  **Open the App:**
    Open [http://localhost:9002](http://localhost:9002) (or your configured port).

## Project Structure

*   `src/app/`: Next.js App Router pages and layouts.
    *   `api/`: API routes (e.g., Stripe webhook).
*   `src/components/`: Reusable UI components.
    *   `ui/`: ShadCN UI components.
    *   `dashboard/`: Dashboard-specific layout components.
    *   `estimates/`: Estimate-related components.
*   `src/lib/`: Core logic and utilities.
    *   `ai/`: Genkit flows and AI-related logic.
    *   `firebase/`: Firebase configuration, admin setup, services.
    *   `storage/`: Local storage and encryption logic.
    *   `export/`: PDF and Excel export functions.
    *   `sync/`: Offline sync queue logic.
    *   `admin/`: Admin-related functions (e.g., role management).
    *   `validation/`: Zod schemas for data validation.
    *   `utils.ts`: General utility functions.
*   `src/contexts/`: React context providers (e.g., AuthContext).
*   `src/hooks/`: Custom React hooks (e.g., useAuth, useToast).
*   `src/types/`: TypeScript type definitions.
*   `src/locales/`: Translation files (en.json, es.json).
*   `src/i18n.ts`: i18next configuration.
*   `public/`: Static assets.
*   `tailwind.config.ts`: Tailwind CSS configuration.
*   `next.config.mjs`: Next.js configuration.
*   `.github/workflows/deploy.yml`: GitHub Actions workflow for deployment.

## Key Features Implemented

*   **Authentication:** Firebase Auth (Sign-up, Login, Password Reset, Email Verification, Session Persistence).
*   **Dashboard:** Protected layout with sidebar navigation.
*   **Estimates:** Fetching and displaying estimates from Firestore (user-specific).
*   **AI Estimate Processing:** Upload handwritten estimate images, extract line items using Genkit (simulated OCR + validation).
*   **QR Code Generation:** Generate QR codes for client acceptance pages (basic implementation).
*   **Styling:** ShadCN UI components and Tailwind CSS with a custom theme.
*   **Firebase Integration:** Firebase SDK (Auth, Firestore), Firebase Admin SDK (server-side).
*   **Genkit Integration:** AI flows for estimate processing and QR code generation.
*   **Offline Persistence:** Firestore offline caching enabled.
*   **Local Encrypted Backup:** AES-256 encryption functions using `crypto-js`.
*   **PDF/Excel Export:** Basic PDF generation (`jspdf`) and Excel export (`exceljs`) with formulas.
*   **Stripe Integration:** API route (`/api/create-stripe-checkout`) to initiate Stripe Checkout subscriptions.
*   **Multilingual Support:** Basic setup with `i18next` for English/Spanish.
*   **Admin Features (Basic):** Functions for setting user roles via Firebase Admin SDK.
*   **AI Preprocessing/Classification (Placeholders):** Placeholder functions using `sharp` for image processing and basic text classification.
*   **Offline Task Queue:** Basic localStorage-based queue for sync tasks.
*   **Deployment:** GitHub Actions workflow for building and deploying to Firebase Hosting.

## Troubleshooting

*   **`FirebaseError: Firebase: Error (auth/api-key-not-valid...`):**
    *   **99% Cause:** Incorrect `.env.local` setup.
    *   **MANDATORY CHECKLIST:**
        1.  **Restart Server:** Stop (`Ctrl+C`) and restart (`npm run dev`) **FIRST**.
        2.  **File Name:** Is it *exactly* `.env.local`?
        3.  **Location:** Is it in the project **root**?
        4.  **`NEXT_PUBLIC_` Prefix:** Did you add `NEXT_PUBLIC_` to **ALL** Firebase *client-side* variables (`API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`)?
        5.  **Correct Values:** Are the values copied *exactly* from Firebase settings? Check `API_KEY` especially.
        6.  **Save:** Did you save `.env.local`?
        7.  **Restart Server AGAIN:** Yes, again.
    *   **Still failing?** See detailed logs in `src/lib/firebase/config.ts` (both terminal and browser console), clear `.next` cache, check Google Cloud Console API key restrictions and enabled APIs (Identity Platform).
*   **Firestore Permissions:** Ensure rules allow `users/{uid}/estimates` access for authenticated users. See example rules in README.
*   **Email Verification:** Check spam, verify email address. Resend button might require login attempt first.
*   **Stripe Errors:**
    *   Ensure `STRIPE_SECRET_KEY` and `STRIPE_PRICE_ID` are correct in `.env.local` (no `NEXT_PUBLIC_` prefix) and server restarted.
    *   Check the Stripe Dashboard logs for specific API errors.
    *   Verify `NEXT_PUBLIC_APP_URL` is correct for redirects.
*   **Encryption Errors:** Ensure `NEXT_PUBLIC_ENCRYPTION_KEY` is set in `.env.local` and the server restarted. Use a strong key.
*   **Admin SDK Errors:**
    *   Ensure `FIREBASE_SERVICE_ACCOUNT` (or `GOOGLE_APPLICATION_CREDENTIALS`) is correctly set up in your environment (server-side only, no `NEXT_PUBLIC_` prefix). See `.env.local` example.
    *   For production (Vercel/Netlify), use the hosting provider's environment variable settings for the service account JSON.
*   **Genkit `GOOGLE_AI_KEY`:** Ensure `GOOGLE_AI_KEY` is set server-side (no `NEXT_PUBLIC_` prefix) in `.env.local` or environment, and server restarted. Check *terminal* logs.
*   **Dependency Issues:** If encountering errors after adding features, ensure all dependencies were installed (`npm install`).

```