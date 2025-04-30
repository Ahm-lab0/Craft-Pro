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

2.  **Set Up Firebase Environment Variables (Crucial Step!)**

    This application **requires** Firebase configuration to connect to your Firebase project. The common `auth/api-key-not-valid` error indicates that these variables are missing, incorrect, or the app hasn't picked them up yet.

    *   **Locate your Firebase Config:**
        *   Go to your Firebase project settings: `https://console.firebase.google.com/project/_/settings/general/` (Replace `_` with your actual project ID if needed).
        *   Scroll down to the "Your apps" section.
        *   If you don't have a Web app (`</>`), create one.
        *   Find your Web app configuration and look for the `firebaseConfig` object. It will look something like this:
            ```javascript
            const firebaseConfig = {
              apiKey: "AIzaSy...",
              authDomain: "your-project-id.firebaseapp.com",
              projectId: "your-project-id",
              storageBucket: "your-project-id.appspot.com",
              messagingSenderId: "...",
              appId: "1:...:web:...",
              measurementId: "G-..." // Optional
            };
            ```
    *   **Create `.env.local` file:**
        *   In the **root directory** of your project (the same level as `package.json`), create a file named exactly `.env.local`.
    *   **Add Variables to `.env.local`:**
        *   Copy the values from your `firebaseConfig` object into the `.env.local` file. **Crucially, you MUST prefix each variable name with `NEXT_PUBLIC_` for it to be accessible in the browser.**

        ```dotenv
        # .env.local (Replace YOUR_... values with your actual Firebase config)
        NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_API_KEY
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
        NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_STORAGE_BUCKET
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_MESSAGING_SENDER_ID
        NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_APP_ID
        # NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=YOUR_MEASUREMENT_ID # This one is optional

        # For Genkit/Google AI (if used - Requires separate setup)
        # GOOGLE_GENAI_API_KEY=YOUR_GOOGLE_AI_API_KEY
        ```
    *   **Save the file.**
    *   **Restart Your Development Server:** This step is essential! After creating or modifying `.env.local`, you **must** stop your development server (Ctrl+C in the terminal) and restart it:
        ```bash
        npm run dev
        # or yarn dev / pnpm dev
        ```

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
    *   **MOST LIKELY CAUSE:** Your Firebase environment variables are not set up correctly in `.env.local`, or you forgot to restart the development server after setting them. This is the most common reason for authentication failures.
    *   **Checklist (MUST DO ALL):**
        1.  **File Name:** Did you create the file named exactly `.env.local` in the **root** of your project (same level as `package.json`)? Not `.env` or `.env.development`.
        2.  **Correct Values:** Did you copy the **correct** values from your Firebase project settings (Web app config)? Double-check the `apiKey`. Make sure there are no extra spaces or characters.
        3.  **`NEXT_PUBLIC_` Prefix:** Did you **prefix every Firebase variable** name with `NEXT_PUBLIC_` (e.g., `NEXT_PUBLIC_FIREBASE_API_KEY`)? This is required by Next.js for browser access. Variables without this prefix will **not** work on the client-side.
        4.  **Save:** Did you save the `.env.local` file after adding the variables?
        5.  **RESTART SERVER:** Did you **STOP** your development server (Ctrl+C in the terminal where `npm run dev` is running) and **RESTART** it completely (`npm run dev`) after creating or modifying `.env.local`? This step is absolutely necessary for Next.js to pick up the new environment variables. Simply saving the file or relying on hot-reloading is often **not enough**.
    *   **Still not working?**
        *   **Check Config File:** Open `src/lib/firebase/config.ts`. Look at the `console.error` messages printed in your terminal (where `npm run dev` is running). Does it explicitly state which variable is missing?
        *   **Clear Cache:** Try clearing the Next.js cache: delete the `.next` folder in your project and restart the server (`npm run dev`).
        *   **Verify API Key in Cloud Console:** Go to your Google Cloud Console -> APIs & Services -> Credentials. Find the API key listed in your Firebase config and ensure it has no restrictions that would block your `localhost:9002` domain (or that it's unrestricted). Also, ensure the Firebase-related APIs (like Identity Platform API) are enabled for your project.
        *   **Typos:** Double-check for typos in the variable names within `.env.local` or in the `src/lib/firebase/config.ts` file where they are accessed (`process.env.NEXT_PUBLIC_...`).
        *   **Temporarily Log:** Temporarily add `console.log('API Key Loaded:', process.env.NEXT_PUBLIC_FIREBASE_API_KEY);` at the top level of `src/lib/firebase/config.ts` (before `initializeApp`) and check your *terminal* (where `npm run dev` is running) when the server starts. Does it print the key or `undefined`? Also check the *browser's* developer console. **Remove this log after debugging.**
*   **Firestore Permissions:** Ensure your Firestore security rules allow authenticated users to read/write to their respective `users/{uid}/estimates` collections. You might need to adjust rules in the Firebase console under Firestore Database > Rules. Default rules often restrict access. You'll need rules like:
    ```firestore
    rules_version = '2';
    service cloud.firestore {
      match /databases/{database}/documents {
        // Allow reads/writes to a user's own estimates collection if authenticated
        match /users/{userId}/estimates/{estimateId} {
          allow read, write: if request.auth != null && request.auth.uid == userId;
        }
      }
    }
    ```
*   **Email Verification Issues:**
    *   Check your spam/junk folder for the verification email.
    *   Ensure the email address used during signup was correct.
    *   If resending fails, check the browser console for specific errors (`auth/too-many-requests`, etc.).
*   **WebAuthn/Biometric Login:** This feature is currently a placeholder. Clicking the "Login with Biometrics" button will show a "Not Implemented" message. Full implementation requires backend setup and handling of public key credentials.
