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

2.  **Set Up Firebase Environment Variables:**

    This application requires Firebase configuration to connect to your Firebase project. The `auth/api-key-not-valid` error indicates these variables are missing or incorrect.

    *   Go to your Firebase project settings: `https://console.firebase.google.com/project/_/settings/general/`
    *   Under "Your apps", find or add a Web app.
    *   Copy the `firebaseConfig` object.
    *   Create a file named `.env.local` in the root of your project (if it doesn't exist).
    *   Add the following variables to `.env.local`, replacing the placeholder values with your actual Firebase config values:

    ```dotenv
    # .env.local
    NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_API_KEY
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_STORAGE_BUCKET
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_MESSAGING_SENDER_ID
    NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_APP_ID
    # NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=YOUR_MEASUREMENT_ID # Optional

    # For Genkit/Google AI (if used)
    # GOOGLE_GENAI_API_KEY=YOUR_GOOGLE_AI_API_KEY
    ```

    **Important:**
    *   Prefix environment variables exposed to the browser with `NEXT_PUBLIC_`.
    *   `.env.local` is ignored by Git by default, keeping your credentials secure. **Never commit your API keys or other sensitive credentials.**
    *   You might need to restart your development server (`npm run dev`) after creating or modifying `.env.local`.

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

*   **`auth/api-key-not-valid`:** Ensure your Firebase environment variables are correctly set in `.env.local` as described in Step 2 and that you've restarted your development server.
*   **Firestore Permissions:** Ensure your Firestore security rules allow authenticated users to read/write to their respective `users/{uid}/estimates` collections.
```