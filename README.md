
# Craft Pro

This is a NextJS starter project for Craft Pro, generated in Firebase Studio.

## Getting Started

1.  **Install Dependencies:**
    ```bash
    pnpm install # Use pnpm as specified in package.json and workflows
    ```
    This installs Next.js, React, Firebase SDKs, Genkit, ShadCN UI, Tailwind CSS, and additional libraries like `crypto-js`, `jspdf`, `exceljs`, `file-saver`, `stripe`, `i18next`, `sharp`, `firebase-admin`.

2.  **Set Up Environment Variables (CRUCIAL STEP!)**

    This application **requires** several environment variables for Firebase, Google AI (Genkit), Stripe, data encryption, and third-party APIs (2050 Materials, 1Build). Missing or incorrect variables are the most common cause of errors, **especially the Firebase API Key**.

    *   **Create `.env.local` file (for local development):** In the **root directory** of your project, create a file named exactly `.env.local`.
    *   **Add Variables to `.env.local`:** Copy the values from your service configurations.

        ```dotenv
        # .env.local (FOR LOCAL DEVELOPMENT ONLY - Replace YOUR_... values)
        # DO NOT commit this file to Git!

        # === REQUIRED Firebase Client Variables (Must start with NEXT_PUBLIC_) ===
        # From Firebase project settings > General > Your apps > Web app config
        NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_FIREBASE_API_KEY  # <--- CHECK THIS VALUE CAREFULLY!
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_FIREBASE_AUTH_DOMAIN
        NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_FIREBASE_STORAGE_BUCKET
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_FIREBASE_MESSAGING_SENDER_ID
        NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_FIREBASE_APP_ID
        NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=YOUR_OPTIONAL_MEASUREMENT_ID # Optional

        # === REQUIRED Google AI / Genkit (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # Create API key in Google AI Studio or Google Cloud Console
        # GOOGLE_AI_KEY=YOUR_GOOGLE_AI_API_KEY # <-- Uncomment and set if using Genkit

        # === OPTIONAL OpenAI API Key (Server-side, NO 'NEXT_PUBLIC_' prefix) - For Voice Transcription (Whisper) ===
        # NOTE: The @genkit-ai/openai package currently cannot be installed (404 error).
        # Voice transcription functionality is DISABLED until this is resolved.
        # If the package becomes available, uncomment the related code and add your key here.
        # OPENAI_API_KEY=YOUR_OPENAI_API_KEY

        # === REQUIRED Stripe Integration ===
        # From Stripe Dashboard > Developers > API keys
        STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY # Server-side, NO 'NEXT_PUBLIC_'
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=YOUR_STRIPE_PUBLISHABLE_KEY # Client-side, NEEDS 'NEXT_PUBLIC_'
        # From Stripe Dashboard > Products > Your Product > Pricing (e.g., price_xxxx)
        STRIPE_PRICE_ID=YOUR_STRIPE_PRICE_ID # Server-side, NO 'NEXT_PUBLIC_'
        # From Stripe Dashboard > Developers > Webhooks > Your Endpoint Signing secret
        STRIPE_WEBHOOK_SECRET=YOUR_STRIPE_WEBHOOK_SECRET # Server-side, NO 'NEXT_PUBLIC_'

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

        # === REQUIRED 2050 Materials API Key (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # Get your API key from 2050 Materials website
        2050_MATERIALS_API_KEY=YOUR_2050_MATERIALS_API_KEY

        # === REQUIRED 1Build API Key (Client-side, NEEDS 'NEXT_PUBLIC_') - Used in Genkit flow via Client ---
        # NOTE: This is less ideal for security. A server-side API route calling the flow is preferred.
        # Get your API key from 1Build (https://1build.com/)
        # NEXT_PUBLIC_1BUILD_API_KEY=YOUR_1BUILD_API_KEY # <-- Uncomment and set if using 1Build flow
        ```
    *   **Save the file.**
    *   **✅ RESTART YOUR DEVELOPMENT SERVER (MANDATORY!):** Stop (`Ctrl+C`) and restart (`pnpm dev`) your development server. Next.js **only reads `.env.local` on startup**. Changes won't apply until you restart.

    **Important Security Notes & Production:**
    *   The `.env.local` file is in `.gitignore`. **NEVER commit this file or your secret keys to Git.**
    *   **For Production (Vercel/Firebase Hosting/GitHub Actions):** Use your hosting provider's environment variable management (e.g., Vercel Environment Variables, GitHub Secrets).
        *   **Crucially, set `NEXT_PUBLIC_APP_URL` to your actual production domain** (e.g., `https://your-app.vercel.app`).
        *   Store `FIREBASE_SERVICE_ACCOUNT` JSON securely in your hosting provider's secrets or environment variables (don't use the file path method in production).
        *   Store `GOOGLE_AI_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_ENCRYPTION_KEY`, `NEXT_PUBLIC_QR_LINK_SECRET`, `2050_MATERIALS_API_KEY` as secrets/environment variables. Note the `NEXT_PUBLIC_` differences.
        *   If the OpenAI package issue is resolved, store `OPENAI_API_KEY` as a secret as well.
        *   Ensure the environment variables used in the GitHub Actions workflows (`deploy.yml`, `flutter-mobile.yml`) are configured as Secrets in your GitHub repository settings.
    *   `NEXT_PUBLIC_ENCRYPTION_KEY`, `NEXT_PUBLIC_QR_LINK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_1BUILD_API_KEY` are exposed client-side. While necessary for client-side encryption/decryption, Stripe Elements, and the current 1Build flow setup, be aware of the implications. For higher security, consider server-side encryption or user-derived keys, and use API routes for sensitive external API calls.

3.  **Run the Development Server:**
    ```bash
    pnpm dev
    ```

4.  **Open the App:**
    Open [http://localhost:9002](http://localhost:9002) (or your configured port).

## Project Structure

*   `src/app/`: Next.js App Router pages and layouts.
    *   `api/`: API routes (e.g., Stripe webhook, voice-to-text, materials, templates).
*   `src/components/`: Reusable UI components.
    *   `ui/`: ShadCN UI components.
    *   `dashboard/`: Dashboard-specific layout components.
    *   `estimates/`: Estimate-related components.
    *   `settings/`: Components for the settings page.
*   `src/lib/`: Core logic and utilities.
    *   `ai/`: Genkit flows and AI-related logic.
        *   `flows/`: Specific Genkit flow implementations (image, text, voice, classification).
    *   `firebase/`: Firebase configuration (client/server), offline setup.
    *   `storage/`: Local storage encryption/decryption logic.
    *   `export/`: PDF and Excel export functions.
    *   `sync/`: Offline sync queue logic.
    *   `admin/`: Admin-related functions (e.g., role management).
    *   `validation/`: Zod schemas for data validation.
    *   `qr/`: QR code generation and link encryption logic.
    *   `genkit/`: Genkit related utilities (e.g., templates).
    *   `jobs/`: Server-side job logic (reminders, reports).
    *   `utils.ts`: General utility functions.
*   `src/contexts/`: React context providers (e.g., AuthContext).
*   `src/hooks/`: Custom React hooks (e.g., useAuth, useToast, useMobile, useEstimate).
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
*   `firestore.rules`: Firestore security rules.
*   `genkit.config.ts`: Genkit configuration.
*   `functions/`: Firebase Cloud Functions code (for scheduled jobs, admin tasks).

## Key Features Implemented

*   **Authentication:** Firebase Auth (Sign-up, Login, Password Reset, Email Verification, Session Persistence).
*   **Dashboard:** Protected layout with sidebar navigation.
*   **Estimates:** Fetching and displaying estimates from Firestore (user-specific). Offline persistence enabled.
*   **AI Estimate Processing:**
    *   Upload handwritten estimate images, extract line items using Genkit (OCR simulation + validation).
    *   Voice input recording (UI + API route).
    *   Voice transcription and item extraction using Genkit (`processVoiceEstimateFlow`, includes placeholder for extraction logic, Whisper transcription disabled).
    *   Text-based extraction of line items from text input using Genkit.
    *   AI Preprocessing (image sharpening/grayscale via `sharp`).
    *   AI Classification (basic keyword-based line item type classification).
*   **QR Code Generation & Client Approval:**
    *   Generate QR codes for client acceptance pages.
    *   Encrypted link data using `crypto-js`.
    *   Public page (`/public/estimate/[token]`) for clients to view and approve/reject estimates.
    *   Server action (`updateClientApproval`) to securely update Firestore based on client input.
    *   Signature capture component (`SignaturePad`).
*   **Styling:** ShadCN UI components and Tailwind CSS with a custom theme.
*   **Firebase Integration:** Firebase SDK (Auth, Firestore with offline cache), Firebase Admin SDK (server-side role/claims management).
*   **Genkit Integration:** AI flows for estimate processing (image, text, voice), QR code generation, material sync.
*   **Offline Capabilities:**
    *   Firestore offline persistence.
    *   Local Encrypted Backup (AES-256 via `crypto-js`).
    *   Offline Task Queue (`localStorage`-based, with sync mechanism).
    *   Offline status indicator.
*   **Export:** PDF (`jspdf`) and Excel (`exceljs`) generation with formulas.
*   **Stripe Integration:**
    *   API route (`/api/create-stripe-checkout`) for subscription initiation.
    *   Stripe Connect onboarding flow (`/api/stripe/create-account-link`).
    *   Stripe webhook handler (`/api/stripe/webhook`) for account updates and payment events.
    *   UI components for Stripe Connect (`PaymentOnboarding`, `StripeStatusBadge`, `StripeDashboardLink`).
*   **Multilingual Support:** Setup with `i18next` for English/Spanish, including a language switcher UI.
*   **Admin Features:** Functions for setting user roles (`setUserRole`). Role-based access control example (`requireAdminRole`).
*   **Scheduled Jobs (Firebase Functions):**
    *   Auto Follow-Up Reminders (`autoFollowup` function).
    *   Monthly Performance Report generation (logic defined, needs scheduler setup).
*   **External API Integrations:**
    *   2050 Materials API route (`/api/materials`) for searching sustainable materials.
    *   1Build API integration via Genkit flow (`materialSyncFlow_1Build` - OLD, potentially).
    *   2050 Materials sync flow via Genkit (`syncMaterialsFlow`).
*   **Estimate Templates:**
    *   UI to create and save estimate templates (`EstimateTemplateForm`).
    *   UI to list and use saved templates (`EstimateTemplateList`).
*   **Voice Notes:**
    *   UI button (`VoiceNoteButton`) to record and save voice notes attached to estimates using browser Speech Recognition.
*   **Client Management System:**
    *   Firestore structure for storing client data (`/users/{userId}/clients/{clientId}`).
    *   Security rules to protect client data.
    *   UI components (`ClientList`, `ClientForm`, `ClientSelector`) for managing clients.
    *   Client profile page (`/clients/[clientId]`) for viewing/editing client details.
    *   Ability to link clients to estimates (via `clientId` field in estimate).
*   **Project Management System (Basic):**
    *   Firestore structure for projects (`/projects/{projectId}`) and subcollections (`tasks`, `milestones`).
    *   Security rules for project data access.
    *   Ability to convert an Estimate into a Project (`ProjectConverter`).
    *   UI components (`ProjectCard`, `ProjectTimeline`, `MilestoneTracker`, `TaskList`, `ProjectStatus`, `ProjectForm`) for managing projects.
    *   Project list page (`/projects`) and detail page (`/projects/[projectId]`).
*   **Local Project File Handling:**
    *   Service (`ProjectFileService`) to create, open, and save project files locally using the File System Access API.
    *   Service (`FileManager`) to manage references to these local file handles using IndexedDB.
    *   UI components (`ProjectManager`, `FileImporter`, `FileViewer`, `PDFViewer`, `DXFViewer`) to interact with local files.
    *   Service (`FirestoreSync`) to manually sync local project data to Firestore.
*   **Deployment:**
    *   GitHub Actions workflow for building and deploying Next.js to Firebase Hosting.
    *   Vercel configuration for Next.js frontend deployment.
    *   GitHub Actions workflow for building Flutter app (Android/iOS) artifacts.

## Troubleshooting

*   **🚨 `FirebaseError: Firebase: Error (auth/api-key-not-valid...)` or similar:**
    *   **MOST LIKELY CAUSE:** Incorrect `.env.local` setup or **missing server restart**.
    *   **MANDATORY CHECKLIST:**
        1.  **Restart Server:** Stop (`Ctrl+C`) and restart (`pnpm dev`) your **entire** development server. **This is the MOST common fix.** Next.js caches environment variables on startup.
        2.  **File Name & Location:** Is the file *exactly* `.env.local` in the **project root** (the same directory as `package.json`)?
        3.  **API Key Variable:** Is `NEXT_PUBLIC_FIREBASE_API_KEY` present in `.env.local`?
        4.  **API Key Value:** Did you copy the *correct* API key value from your Firebase project settings (Project settings -> General -> Your apps -> Web app -> SDK setup and configuration -> Config -> `apiKey`)? Double-check for typos or extra characters. It should be a long string with no spaces.
        5.  **`NEXT_PUBLIC_` Prefix:** Did you add `NEXT_PUBLIC_` to **ALL** required Firebase *client-side* variables (`API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`)? The error might mention `API_KEY`, but another missing `NEXT_PUBLIC_` variable can cause issues.
        6.  **Other Variables:** Ensure `AUTH_DOMAIN`, `PROJECT_ID`, etc., are also correct. Check for placeholders like `YOUR_...`.
        7.  **Save:** Did you save `.env.local` after making changes?
        8.  **Restart Server AGAIN:** Yes, restart it again (`Ctrl+C`, then `pnpm dev`) after confirming all the above.
    *   **Still failing?**
        *   Check the *browser console* for more detailed Firebase errors.
        *   Check the *terminal console* where `pnpm dev` is running for logs from `src/lib/firebase/config.ts` (it performs checks on startup). It should explicitly state "✅ Firebase Client Config: All required variables appear to be present."
        *   Clear Next.js cache: Delete the `.next` folder and restart the server.
        *   Verify in Google Cloud Console that the API key is enabled and doesn't have restrictions (e.g., HTTP referrers) preventing access from `localhost`.
        *   Ensure the necessary Firebase APIs (like Identity Platform) are enabled in your Google Cloud project.
*   **Firestore Permissions:** Ensure rules (`firestore.rules`) allow required access for users, public tokens, or cloud functions. Test rules in the Firebase console simulator. Check collection group queries require appropriate indexes. Verify rules for `projects`, `clients`, and subcollections.
*   **Email Verification:** Check spam folder. Verify email address is correct. The resend button might require a login attempt first or entering the email. Ensure Firebase Auth email provider is enabled.
*   **Stripe Errors:**
    *   Ensure `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` are correct in your environment (`.env.local` or production variables) and the server restarted.
    *   Check the Stripe Dashboard logs for specific API errors.
    *   Check the webhook logs in your Stripe dashboard and the server-side logs (`/api/stripe/webhook`) for processing errors. Ensure the webhook endpoint is correctly configured in Stripe and the `STRIPE_WEBHOOK_SECRET` matches.
    *   Verify `NEXT_PUBLIC_APP_URL` is correct for redirects in your environment.
*   **Encryption Errors:** Ensure `NEXT_PUBLIC_ENCRYPTION_KEY` and `NEXT_PUBLIC_QR_LINK_SECRET` are set in your environment and the server restarted. Use strong keys. Mismatched keys between encryption and decryption will cause failures.
*   **Admin SDK Errors:**
    *   Ensure `FIREBASE_SERVICE_ACCOUNT` (JSON string) or `GOOGLE_APPLICATION_CREDENTIALS` (file path) is correctly set up in your *server-side* environment. See `.env.local` example and production notes.
    *   For production (Vercel/Netlify/GitHub Actions), use the hosting provider's environment variable settings for the service account JSON. Check IAM permissions for the service account in GCP.
*   **Genkit `GOOGLE_AI_KEY`:** Ensure `GOOGLE_AI_KEY` is set server-side in your environment and server restarted. Check *terminal* logs. Ensure the Gemini API is enabled in your Google Cloud project.
*   **Voice Transcription Errors (Whisper - DISABLED):**
    *   The `@genkit-ai/openai` package required for Whisper transcription is currently unavailable via npm (`404 Not Found`). Voice input functionality will extract items from placeholder text.
    *   If the package becomes available, ensure `OPENAI_API_KEY` is set server-side and uncomment the related code.
*   **Dependency Issues:** If encountering errors after adding features, ensure all dependencies were installed (`pnpm install`). Check for conflicting peer dependencies (e.g., `firebase` vs `reactfire`). Resolve any dependency conflicts reported by `pnpm install`.
*   **API Key Errors (2050 Materials / 1Build):** Ensure `2050_MATERIALS_API_KEY` and `NEXT_PUBLIC_1BUILD_API_KEY` are correctly set in your environment and the server restarted. Check API key validity and usage limits on the respective service dashboards.
*   **Scheduled Function Errors:** Check Firebase Cloud Functions logs in the GCP console. Ensure the function has the necessary IAM permissions (e.g., Firestore access). Verify scheduler configuration (cron syntax, timezone). Test the underlying Cloud Function directly.
*   **Build Errors:** Check build logs in your CI/CD pipeline (GitHub Actions, Vercel) for TypeScript errors, missing dependencies, or environment variable issues. Ensure required `NEXT_PUBLIC_` variables are available at build time if needed.
*   **Offline Sync Errors:** Check browser console logs for errors related to `localStorage` (quota exceeded?) or the `syncFn` passed to `processSyncQueue`. Verify network status changes trigger the queue processing correctly. Check Firestore rules allow writes from the authenticated user context used by `syncFn`.
*   **Client/Project Management Errors:** Verify Firestore rules allow read/write access for the logged-in user to relevant paths. Check that `userId` is being correctly passed/used. Ensure components handle loading/error states correctly.
*   **File System Access API Errors:** This API is only supported in modern Chromium browsers. Check console logs for permission errors (user might have denied access). IndexedDB errors (used by `FileManager`) can also occur.

```
- src/README.md</file>
    <description>Add more specific troubleshooting steps for `auth/api-key-not-valid` error, emphasizing checking `.env.local` and restarting the server.</description>
    <content><![CDATA[
# Craft Pro

This is a NextJS starter project for Craft Pro, generated in Firebase Studio.

## Getting Started

1.  **Install Dependencies:**
    ```bash
    pnpm install # Use pnpm as specified in package.json and workflows
    ```
    This installs Next.js, React, Firebase SDKs, Genkit, ShadCN UI, Tailwind CSS, and additional libraries like `crypto-js`, `jspdf`, `exceljs`, `file-saver`, `stripe`, `i18next`, `sharp`, `firebase-admin`.

2.  **Set Up Environment Variables (CRUCIAL STEP!)**

    This application **requires** several environment variables for Firebase, Google AI (Genkit), Stripe, data encryption, and third-party APIs (2050 Materials, 1Build). Missing or incorrect variables are the most common cause of errors.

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

        # === REQUIRED Stripe Integration ===
        # From Stripe Dashboard > Developers > API keys
        STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY # Server-side, NO 'NEXT_PUBLIC_'
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=YOUR_STRIPE_PUBLISHABLE_KEY # Client-side, NEEDS 'NEXT_PUBLIC_'
        # From Stripe Dashboard > Products > Your Product > Pricing (e.g., price_xxxx)
        STRIPE_PRICE_ID=YOUR_STRIPE_PRICE_ID # Server-side, NO 'NEXT_PUBLIC_'
        # From Stripe Dashboard > Developers > Webhooks > Your Endpoint Signing secret
        STRIPE_WEBHOOK_SECRET=YOUR_STRIPE_WEBHOOK_SECRET # Server-side, NO 'NEXT_PUBLIC_'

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

        # === REQUIRED 2050 Materials API Key (Server-side, NO 'NEXT_PUBLIC_' prefix) ===
        # Get your API key from 2050 Materials website
        2050_MATERIALS_API_KEY=YOUR_2050_MATERIALS_API_KEY

        # === REQUIRED 1Build API Key (Client-side, NEEDS 'NEXT_PUBLIC_') - Used in Genkit flow via Client ---
        # NOTE: This is less ideal for security. A server-side API route calling the flow is preferred.
        # Get your API key from 1Build (https://1build.com/)
        NEXT_PUBLIC_1BUILD_API_KEY=YOUR_1BUILD_API_KEY
        ```
    *   **Save the file.**
    *   **✅ RESTART YOUR DEVELOPMENT SERVER (MANDATORY!):** Stop (`Ctrl+C`) and restart (`pnpm dev`) your development server. Next.js only reads `.env.local` on startup.

    **Important Security Notes & Production:**
    *   The `.env.local` file is in `.gitignore`. **NEVER commit this file or your secret keys to Git.**
    *   **For Production (Vercel/Firebase Hosting/GitHub Actions):** Use your hosting provider's environment variable management (e.g., Vercel Environment Variables, GitHub Secrets).
        *   **Crucially, set `NEXT_PUBLIC_APP_URL` to your actual production domain** (e.g., `https://your-app.vercel.app`).
        *   Store `FIREBASE_SERVICE_ACCOUNT` JSON securely in your hosting provider's secrets or environment variables (don't use the file path method in production).
        *   Store `GOOGLE_AI_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_ENCRYPTION_KEY`, `NEXT_PUBLIC_QR_LINK_SECRET`, `2050_MATERIALS_API_KEY`, and `NEXT_PUBLIC_1BUILD_API_KEY` as secrets/environment variables. Note the `NEXT_PUBLIC_` differences.
        *   If the OpenAI package issue is resolved, store `OPENAI_API_KEY` as a secret as well.
        *   Ensure the environment variables used in the GitHub Actions workflows (`deploy.yml`, `flutter-mobile.yml`) are configured as Secrets in your GitHub repository settings.
    *   `NEXT_PUBLIC_ENCRYPTION_KEY`, `NEXT_PUBLIC_QR_LINK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_1BUILD_API_KEY` are exposed client-side. While necessary for client-side encryption/decryption, Stripe Elements, and the current 1Build flow setup, be aware of the implications. For higher security, consider server-side encryption or user-derived keys, and use API routes for sensitive external API calls.

3.  **Run the Development Server:**
    ```bash
    pnpm dev
    ```

4.  **Open the App:**
    Open [http://localhost:9002](http://localhost:9002) (or your configured port).

## Project Structure

*   `src/app/`: Next.js App Router pages and layouts.
    *   `api/`: API routes (e.g., Stripe webhook, voice-to-text, materials, templates).
*   `src/components/`: Reusable UI components.
    *   `ui/`: ShadCN UI components.
    *   `dashboard/`: Dashboard-specific layout components.
    *   `estimates/`: Estimate-related components.
    *   `settings/`: Components for the settings page.
*   `src/lib/`: Core logic and utilities.
    *   `ai/`: Genkit flows and AI-related logic.
        *   `flows/`: Specific Genkit flow implementations (image, text, voice, classification).
    *   `firebase/`: Firebase configuration (client/server), offline setup.
    *   `storage/`: Local storage encryption/decryption logic.
    *   `export/`: PDF and Excel export functions.
    *   `sync/`: Offline sync queue logic.
    *   `admin/`: Admin-related functions (e.g., role management).
    *   `validation/`: Zod schemas for data validation.
    *   `qr/`: QR code generation and link encryption logic.
    *   `genkit/`: Genkit related utilities (e.g., templates).
    *   `jobs/`: Server-side job logic (reminders, reports).
    *   `utils.ts`: General utility functions.
*   `src/contexts/`: React context providers (e.g., AuthContext).
*   `src/hooks/`: Custom React hooks (e.g., useAuth, useToast, useMobile, useEstimate).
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
*   `firestore.rules`: Firestore security rules.
*   `genkit.config.ts`: Genkit configuration.
*   `functions/`: Firebase Cloud Functions code (for scheduled jobs, admin tasks).

## Key Features Implemented

*   **Authentication:** Firebase Auth (Sign-up, Login, Password Reset, Email Verification, Session Persistence).
*   **Dashboard:** Protected layout with sidebar navigation.
*   **Estimates:** Fetching and displaying estimates from Firestore (user-specific). Offline persistence enabled.
*   **AI Estimate Processing:**
    *   Upload handwritten estimate images, extract line items using Genkit (OCR simulation + validation).
    *   Voice input recording (UI + API route).
    *   Voice transcription and item extraction using Genkit (`processVoiceEstimateFlow`, includes placeholder for extraction logic, Whisper transcription disabled).
    *   Text-based extraction of line items from text input using Genkit.
    *   AI Preprocessing (image sharpening/grayscale via `sharp`).
    *   AI Classification (basic keyword-based line item type classification).
*   **QR Code Generation & Client Approval:**
    *   Generate QR codes for client acceptance pages.
    *   Encrypted link data using `crypto-js`.
    *   Public page (`/public/estimate/[token]`) for clients to view and approve/reject estimates.
    *   Server action (`updateClientApproval`) to securely update Firestore based on client input.
    *   Signature capture component (`SignaturePad`).
*   **Styling:** ShadCN UI components and Tailwind CSS with a custom theme.
*   **Firebase Integration:** Firebase SDK (Auth, Firestore with offline cache), Firebase Admin SDK (server-side role/claims management).
*   **Genkit Integration:** AI flows for estimate processing (image, text, voice), QR code generation, material sync.
*   **Offline Capabilities:**
    *   Firestore offline persistence.
    *   Local Encrypted Backup (AES-256 via `crypto-js`).
    *   Offline Task Queue (`localStorage`-based, with sync mechanism).
    *   Offline status indicator.
*   **Export:** PDF (`jspdf`) and Excel (`exceljs`) generation with formulas.
*   **Stripe Integration:**
    *   API route (`/api/create-stripe-checkout`) for subscription initiation.
    *   Stripe Connect onboarding flow (`/api/stripe/create-account-link`).
    *   Stripe webhook handler (`/api/stripe/webhook`) for account updates and payment events.
    *   UI components for Stripe Connect (`PaymentOnboarding`, `StripeStatusBadge`, `StripeDashboardLink`).
*   **Multilingual Support:** Setup with `i18next` for English/Spanish, including a language switcher UI.
*   **Admin Features:** Functions for setting user roles (`setUserRole`). Role-based access control example (`requireAdminRole`).
*   **Scheduled Jobs (Firebase Functions):**
    *   Auto Follow-Up Reminders (`autoFollowup` function).
    *   Monthly Performance Report generation (logic defined, needs scheduler setup).
*   **External API Integrations:**
    *   2050 Materials API route (`/api/materials`) for searching sustainable materials.
    *   1Build API integration via Genkit flow (`materialSyncFlow_1Build` - OLD, replaced by 2050).
    *   2050 Materials sync flow via Genkit (`syncMaterialsFlow`).
*   **Estimate Templates:**
    *   UI to create and save estimate templates (`EstimateTemplateForm`).
    *   UI to list and use saved templates (`EstimateTemplateList`).
*   **Voice Notes:**
    *   UI button (`VoiceNoteButton`) to record and save voice notes attached to estimates using browser Speech Recognition.
*   **Client Management System:**
    *   Firestore structure for storing client data (`/users/{userId}/clients/{clientId}`).
    *   Security rules to protect client data.
    *   UI components (`ClientList`, `ClientForm`, `ClientSelector`) for managing clients.
    *   Client profile page (`/clients/[clientId]`) for viewing/editing client details.
    *   Ability to link clients to estimates (via `clientId` field in estimate).
*   **Project Management System (Basic):**
    *   Firestore structure for projects (`/projects/{projectId}`) and subcollections (`tasks`, `milestones`).
    *   Security rules for project data access.
    *   Ability to convert an Estimate into a Project (`ProjectConverter`).
    *   UI components (`ProjectCard`, `ProjectTimeline`, `MilestoneTracker`, `TaskList`, `ProjectStatus`, `ProjectForm`) for managing projects.
    *   Project list page (`/projects`) and detail page (`/projects/[projectId]`).
*   **Local Project File Handling:**
    *   Service (`ProjectFileService`) to create, open, and save project files locally using the File System Access API.
    *   Service (`FileManager`) to manage references to these local file handles using IndexedDB.
    *   UI components (`ProjectManager`, `FileImporter`, `FileViewer`, `PDFViewer`, `DXFViewer`) to interact with local files.
    *   Service (`FirestoreSync`) to manually sync local project data to Firestore.
*   **Deployment:**
    *   GitHub Actions workflow for building and deploying Next.js to Firebase Hosting.
    *   Vercel configuration for Next.js frontend deployment.
    *   GitHub Actions workflow for building Flutter app (Android/iOS) artifacts.

## Troubleshooting

*   **`FirebaseError: Firebase: Error (auth/api-key-not-valid...` or similar):**
    *   **MOST LIKELY CAUSE:** Incorrect `.env.local` setup or missing restart.
    *   **CRITICAL CHECKLIST:**
        1.  **Restart Server:** Stop (`Ctrl+C`) and restart (`pnpm dev`) your **entire** development server. This is the most common fix.
        2.  **File Name & Location:** Is the file *exactly* `.env.local` in the **project root**?
        3.  **API Key Variable:** Is `NEXT_PUBLIC_FIREBASE_API_KEY` present in `.env.local`?
        4.  **API Key Value:** Did you copy the *correct* API key value from your Firebase project settings (Project settings -> General -> Your apps -> Web app -> SDK setup and configuration -> Config -> `apiKey`)? Double-check for typos or extra characters. It should be a long string, often starting with "AIzaSy...". Check for spaces.
        5.  **`NEXT_PUBLIC_` Prefix:** Did you add `NEXT_PUBLIC_` to **ALL** required Firebase *client-side* variables (`API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`)?
        6.  **Other Variables:** Ensure `AUTH_DOMAIN`, `PROJECT_ID`, etc., are also correct and not placeholders like `YOUR_...`.
        7.  **Save:** Did you save `.env.local` after making changes?
        8.  **Restart Server AGAIN:** Yes, restart it again (`Ctrl+C`, then `pnpm dev`) after confirming all the above.
    *   **Still failing?**
        *   Check the *browser console* for more detailed Firebase errors.
        *   Check the *terminal console* where `pnpm dev` is running for logs from `src/lib/firebase/config.ts`. It should clearly state whether the config check passed or failed and list the specific missing variables.
        *   Clear Next.js cache: Delete the `.next` folder and restart the server.
        *   Verify in Google Cloud Console that the API key is enabled and doesn't have restrictions (e.g., HTTP referrers) preventing access from `localhost`.
        *   Ensure the necessary Firebase APIs (like Identity Platform) are enabled in your Google Cloud project.
*   **Firestore Permissions:** Ensure rules (`firestore.rules`) allow required access for users and potentially public tokens or cloud functions. Test rules in the Firebase console simulator. Check collection group queries require appropriate indexes. Check rules for `projects`, `clients`, and their subcollections.
*   **Email Verification:** Check spam, verify email address. Resend button might require login attempt first or entering the email. Ensure Firebase Auth email provider is enabled.
*   **Stripe Errors:**
    *   Ensure `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` are correct in your environment (local `.env.local` or production environment variables) and the server restarted.
    *   Check the Stripe Dashboard logs for specific API errors.
    *   Check the webhook logs in your Stripe dashboard and the server-side logs (`/api/stripe/webhook`) for processing errors. Ensure the webhook endpoint is correctly configured in Stripe and the `STRIPE_WEBHOOK_SECRET` matches.
    *   Verify `NEXT_PUBLIC_APP_URL` is correct for redirects in your environment.
*   **Encryption Errors:** Ensure `NEXT_PUBLIC_ENCRYPTION_KEY` and `NEXT_PUBLIC_QR_LINK_SECRET` are set in your environment and the server restarted. Use strong keys. Mismatched keys between encryption and decryption will cause failures.
*   **Admin SDK Errors:**
    *   Ensure `FIREBASE_SERVICE_ACCOUNT` (or `GOOGLE_APPLICATION_CREDENTIALS`) is correctly set up in your environment (server-side only). See `.env.local` example and production notes.
    *   For production (Vercel/Netlify/GitHub Actions), use the hosting provider's environment variable settings for the service account JSON. Check IAM permissions for the service account in GCP.
*   **Genkit `GOOGLE_AI_KEY`:** Ensure `GOOGLE_AI_KEY` is set server-side in your environment and server restarted. Check *terminal* logs. Ensure the Gemini API is enabled in your Google Cloud project.
*   **Voice Transcription Errors (Whisper - DISABLED):**
    *   The `@genkit-ai/openai` package required for Whisper transcription is currently unavailable via npm (`404 Not Found`). Voice input functionality will extract items from placeholder text.
    *   If the package becomes available, ensure `OPENAI_API_KEY` is set server-side and uncomment the related code in `genkit.config.ts`, `src/ai/ai-instance.ts`, `src/ai/flows/process-voice-estimate.ts`, and `src/app/api/voice-to-text/route.ts`.
*   **Dependency Issues:** If encountering errors after adding features, ensure all dependencies were installed (`pnpm install`). Check for conflicting peer dependencies (like `genkit` versions or `reactfire`/`firebase`). Resolve any dependency conflicts reported by `pnpm install`. Use `patch-package` if necessary for temporary fixes.
*   **API Key Errors (2050 Materials / 1Build):** Ensure `2050_MATERIALS_API_KEY` and `NEXT_PUBLIC_1BUILD_API_KEY` are correctly set in `.env.local` (local) or environment variables (production) and the server restarted. Check API key validity and usage limits on the respective service dashboards.
*   **Scheduled Function Errors:** Check Firebase Cloud Functions logs in the GCP console. Ensure the function has the necessary IAM permissions (e.g., Firestore access). Verify scheduler configuration (cron syntax, timezone). Test the underlying Cloud Function directly.
*   **Build Errors:** Check the build logs in your CI/CD pipeline (GitHub Actions, Vercel) for specific errors related to TypeScript, missing dependencies, or environment variable issues during the build process. Ensure all required `NEXT_PUBLIC_` variables are available at build time if needed.
*   **Offline Sync Errors:** Check browser console logs for errors related to `localStorage` (quota exceeded?) or the `syncFn` passed to `processSyncQueue`. Verify network status changes trigger the queue processing correctly. Check Firestore rules allow writes from the authenticated user context used by `syncFn`.
*   **Client/Project Management Errors:** Verify Firestore rules allow read/write access for the logged-in user to `/users/{userId}/clients/{clientId}` and `/projects/{projectId}` (and subcollections). Check that `userId` is being correctly passed/used in queries and document paths. Ensure components like `ClientList`, `ProjectList` handle loading/error states correctly if Firestore reads fail.
*   **File System Access API Errors:** This API is only supported in modern Chromium browsers. Ensure you are using a compatible browser. Check console logs for permission errors (user might have denied access). IndexedDB errors (used by `FileManager`) can also occur (quota exceeded, etc.).


```