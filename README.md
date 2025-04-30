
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

2.  **Set Up Firebase Environment Variables (CRUCIAL STEP!)**

    This application **requires** Firebase configuration to connect to your Firebase project. The common **`auth/api-key-not-valid`** error indicates that these variables are missing, incorrect, or the app hasn't picked them up yet. Follow these steps meticulously:

    *   **Locate your Firebase Config:**
        *   Go to your Firebase project settings: `https://console.firebase.google.com/project/_/settings/general/` (Replace `_` with your actual project ID if needed).
        *   Scroll down to the "Your apps" section.
        *   If you don't have a Web app (`</>`), create one.
        *   Find your Web app configuration and look for the `firebaseConfig` object. It will look something like this:
            ```javascript
            const firebaseConfig = {
              apiKey: "AIzaSy...", // <= This is especially important!
              authDomain: "your-project-id.firebaseapp.com",
              projectId: "your-project-id",
              storageBucket: "your-project-id.appspot.com",
              messagingSenderId: "...",
              appId: "1:...:web:...",
              measurementId: "G-..." // Optional
            };
            ```
    *   **Create `.env.local` file:**
        *   In the **root directory** of your project (the same level as `package.json`), create a file named exactly `.env.local`. **Do not name it `.env` or anything else.**
    *   **Add Variables to `.env.local`:**
        *   Copy the values from your `firebaseConfig` object into the `.env.local` file.
        *   **Crucially, you MUST prefix each variable name with `NEXT_PUBLIC_` for it to be accessible in the browser.** Variables *without* this prefix are only available on the server (during build, in Server Components, or API routes) and **will cause the `auth/api-key-not-valid` error on the client-side (login/signup pages).**

        ```dotenv
        # .env.local (Replace YOUR_... values with your actual Firebase config)

        # === REQUIRED Firebase Variables (Must start with NEXT_PUBLIC_) ===
        # The API Key is the most common cause of 'auth/api-key-not-valid' if wrong/missing prefix.
        NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_API_KEY
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
        NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID

        # === Optional but Recommended Firebase Variables (Must start with NEXT_PUBLIC_ if used client-side) ===
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_STORAGE_BUCKET
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_MESSAGING_SENDER_ID
        NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_APP_ID
        # NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=YOUR_MEASUREMENT_ID # Optional

        # === Genkit/Google AI (Requires separate setup - typically server-side) ===
        # This key is usually used server-side, so it typically SHOULD NOT have the NEXT_PUBLIC_ prefix.
        # Only add the prefix if you have a specific reason to expose it client-side (generally not recommended).
        # GOOGLE_GENAI_API_KEY=YOUR_GOOGLE_AI_API_KEY
        ```
    *   **Save the file.**
    *   **✅ RESTART YOUR DEVELOPMENT SERVER (MANDATORY!):** This step is absolutely essential! After creating or modifying `.env.local`, you **MUST** stop your development server (Ctrl+C in the terminal) and restart it:
        ```bash
        npm run dev
        # or yarn dev / pnpm dev
        ```
        **Next.js only reads `.env.local` variables during the build/startup process. Hot-reloading is NOT enough.**

    **Important Security Note:**
    *   The `.env.local` file is included in `.gitignore` by default. **NEVER commit this file or your secret API keys to version control (like Git).**

3.  **Run the Development Server:**
    ```bash
    npm run dev
    # or
    yarn dev
    # or
    pnpm dev
    ```

4.  **Open the App:**
    Open [http://localhost:9002](http://localhost:9002) (or your configured port) in your browser.

## Project Structure

*   `src/app/`: Contains the application pages using the Next.js App Router.
*   `src/components/`: Reusable UI components (including ShadCN UI).
*   `src/lib/`: Utility functions and library configurations (like Firebase).
*   `src/contexts/`: React context providers (e.g., AuthContext).
*   `src/hooks/`: Custom React hooks.
*   `src/types/`: TypeScript type definitions.
*   `src/ai/`: Genkit AI flows and configurations.
*   `public/`: Static assets.
*   `tailwind.config.ts`: Tailwind CSS configuration.
*   `next.config.ts`: Next.js configuration.

## Key Features Implemented

*   **Authentication:** Firebase Auth for login, sign up, password reset, and email verification. Session persistence options (keep logged in). Basic WebAuthn placeholder button.
*   **Dashboard:** Protected dashboard layout using a custom ShadCN-based sidebar component. Handles unauthenticated and unverified email states.
*   **Estimates Page:** Displays estimates fetched from Firestore (user-specific collection `users/{uid}/estimates`), handles loading/empty states, basic offline indicator.
*   **QR Code Generation:** Page and functionality to generate client acceptance QR codes using a Genkit flow (`generateClientAcceptancePageFlow`). Displays the QR code for a given Quote ID. QR generation is integrated into the EstimateCard component as well.
*   **Styling:** Uses ShadCN UI components and Tailwind CSS with a custom theme defined in `src/app/globals.css`.
*   **Firebase Integration:** Uses `firebase` SDK for Auth and Firestore, `genkit` for AI flows.

## Troubleshooting

*   **`FirebaseError: Firebase: Error (auth/api-key-not-valid...`):**
    *   **MOST LIKELY CAUSE:** Your Firebase environment variables are not set up correctly in `.env.local`, **specifically missing the `NEXT_PUBLIC_` prefix for client-side variables (like `API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`)**, or you **forgot to restart the development server** after setting/changing them. This accounts for >95% of this error.
    *   **MANDATORY CHECKLIST (DO ALL STEPS IN ORDER):**
        1.  **✅ Restart Server (FIRST!):** Stop your development server (Ctrl+C) and restart it (`npm run dev`). Do this *every time* you change `.env.local`.
        2.  **File Name:** Is the file named *exactly* `.env.local`? (Not `.env`, `.local.env`, etc.)
        3.  **Location:** Is `.env.local` in the **root directory** of your project (same level as `package.json`)?
        4.  **✅ `NEXT_PUBLIC_` Prefix:** Did you add the `NEXT_PUBLIC_` prefix to **ALL** Firebase variables needed by the browser? This includes:
            *   `NEXT_PUBLIC_FIREBASE_API_KEY` (Most critical one for this error!)
            *   `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
            *   `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
            *   `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` (if used client-side)
            *   `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` (if used client-side)
            *   `NEXT_PUBLIC_FIREBASE_APP_ID` (if used client-side)
            *   *(Server-side keys like `GOOGLE_GENAI_API_KEY` should usually *not* have this prefix)*
        5.  **Correct Values:** Did you copy the **exact** values from your Firebase project settings (Web app config)? Double-check the `apiKey` value for typos, extra spaces, or missing characters. Ensure it's enclosed in quotes if it contains special characters, although typically not needed if copied directly. Example: `NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXX`
        6.  **Save:** Did you save the `.env.local` file?
        7.  **✅ Restart Server AGAIN:** Seriously, restart it one more time just to be absolutely sure (`npm run dev`).
    *   **Still getting the error?**
        *   **Check Config Loading Logs:** Open `src/lib/firebase/config.ts`. Look for the detailed error messages printed in your **terminal** (where `npm run dev` is running) when the server starts. Does it explicitly state which variable is `MISSING/INVALID!`? Does it say "Firebase App Initialization SKIPPED" or "FAILED"? Fix the issues reported there.
        *   **Clear Cache:** Stop the server, delete the `.next` folder in your project, and restart the server (`npm run dev`).
        *   **Verify API Key in Cloud Console:** Go to your Google Cloud Console -> APIs & Services -> Credentials. Find the API key listed in your Firebase config (`NEXT_PUBLIC_FIREBASE_API_KEY`).
            *   Ensure it has **no restrictions** or that the restrictions explicitly allow your development domain (e.g., `localhost:9002`). Temporarily removing restrictions can help diagnose.
            *   Check that required APIs (like **Identity Platform API**, Firebase Management API, etc.) are **enabled** for your project in the Google Cloud Console under APIs & Services -> Library.
        *   **Typos:** Meticulously check for typos in variable names inside `.env.local` and where they are used (`process.env.NEXT_PUBLIC_...` in `config.ts`). Case matters!
        *   **Temporarily Log in Component:** (Use with extreme caution!) Temporarily add `console.log('API Key in component:', process.env.NEXT_PUBLIC_FIREBASE_API_KEY);` right before the `signInWithEmailAndPassword` or `createUserWithEmailAndPassword` call in your login/signup component. Check the **browser's developer console**. Does it print the key or `undefined`? If `undefined`, the variable isn't reaching the client (likely missing prefix or restart needed). **Remove this log immediately after debugging.**
*   **Firestore Permissions:** Ensure your Firestore security rules allow authenticated users to read/write to their respective `users/{uid}/estimates` collections. You might need to adjust rules in the Firebase console under Firestore Database > Rules. Default rules often restrict access. You'll need rules like:
    ```firestore
    rules_version = '2';
    service cloud.firestore {
      match /databases/{database}/documents {
        // Allow reads/writes to a user's own estimates collection if authenticated
        match /users/{userId}/estimates/{estimateId} {
          allow read, write: if request.auth != null && request.auth.uid == userId;
        }
        // Add other rules as needed for other collections
      }
    }
    ```
*   **Email Verification Issues:**
    *   Check your spam/junk folder for the verification email.
    *   Ensure the email address used during signup was correct.
    *   If resending fails, check the browser console for specific errors (`auth/too-many-requests`, etc.). The "Resend" button might require the user to be partially authenticated or provide credentials again depending on the implementation. Check the console logs in `src/app/login/page.tsx`'s `handleResendVerification`.
*   **WebAuthn/Biometric Login:** This feature is currently a placeholder. Clicking the "Login with Biometrics" button will show a "Not Implemented" message. Full implementation requires backend setup and handling of public key credentials.
*   **Genkit `GOOGLE_GENAI_API_KEY`:** If you use Genkit features, ensure the `GOOGLE_GENAI_API_KEY` is set in your environment (e.g., `.env.local` or system environment). This key is typically loaded on the *server-side* and **should NOT** have the `NEXT_PUBLIC_` prefix unless specifically needed client-side (which is less common for GenAI keys). If Genkit flows fail, check the *terminal* logs where `npm run dev` or `genkit start` is running for errors related to this key.
