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

*   **Authentication:** Firebase Auth for login and sign up.
*   **Dashboard:** Basic dashboard layout using a custom ShadCN-based sidebar component.
*   **Estimates Page:** Displays estimates fetched from Firestore (user-specific collection `users/{uid}/estimates`), handles loading/empty states, basic offline indicator.
*   **QR Code Generation:** Page and functionality to generate client acceptance QR codes using a Genkit flow (`generateClientAcceptancePageFlow`). Displays the QR code for a given Quote ID. QR generation is integrated into the EstimateCard component as well.
*   **Styling:** Uses ShadCN UI components and Tailwind CSS with a custom theme defined in `src/app/globals.css`.
*   **Firebase Integration:** Uses `firebase` SDK for Auth and Firestore, `genkit` for AI flows.

## Troubleshooting

*   **`FirebaseError: Firebase: Error (auth/api-key-not-valid...`:**
    *   **MOST LIKELY CAUSE:** Your Firebase environment variables are not set up correctly in `.env.local`.
    *   **Checklist:**
        1.  Did you create the `.env.local` file in the **root** of your project?
        2.  Did you copy the **correct** values from your Firebase project settings (Web app config)? Double-check the `apiKey`.
        3.  Did you **prefix every variable** name with `NEXT_PUBLIC_` (e.g., `NEXT_PUBLIC_FIREBASE_API_KEY`)? This is required by Next.js for browser access.
        4.  Did you **restart** your development server (`npm run dev`) after creating or modifying `.env.local`? This is absolutely necessary.
        5.  If you recently created the Firebase project or web app, wait a minute or two for the configuration to fully propagate.
    *   **Still not working?** Try clearing the Next.js cache by deleting the `.next` folder in your project and restarting the server again.
*   **Firestore Permissions:** Ensure your Firestore security rules allow authenticated users to read/write to their respective `users/{uid}/estimates` collections. You might need to adjust rules in the Firebase console under Firestore Database > Rules. Default rules often restrict access.
```