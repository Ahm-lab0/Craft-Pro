# Craft Pro - Technical Documentation

**Version:** 1.0.0
**Last Updated:** [Current Date]

---

**Table of Contents**

1.  [Project Overview](#project-overview)
    *   [Purpose & Target Audience](#purpose--target-audience)
    *   [Core Features List](#core-features-list)
2.  [System Architecture](#system-architecture)
    *   [Architecture Diagram Description](#architecture-diagram-description)
    *   [Component Breakdown](#component-breakdown)
3.  [Technology Stack](#technology-stack)
4.  [Technical Specifications](#technical-specifications)
    *   [Data Model](#data-model)
    *   [API Documentation](#api-documentation)
    *   [Security Protocols](#security-protocols)
    *   [Performance Benchmarks](#performance-benchmarks)
5.  [User Guide](#user-guide)
    *   [Target Audience Paths](#target-audience-paths)
    *   [Installation Instructions](#installation-instructions)
    *   [Feature Usage Walkthroughs](#feature-usage-walkthroughs)
    *   [Troubleshooting Common Issues](#troubleshooting-common-issues)
    *   [Keyboard Shortcuts Cheat Sheet](#keyboard-shortcuts-cheat-sheet)
6.  [Development Documentation](#development-documentation)
    *   [Contribution Guidelines](#contribution-guidelines)
    *   [Testing Procedures](#testing-procedures)
    *   [Deployment Strategy](#deployment-strategy)
    *   [Version Control Practices](#version-control-practices)
7.  [Maintenance & Support](#maintenance--support)
    *   [Monitoring Setup](#monitoring-setup)
    *   [Backup/Recovery Processes](#backuprecovery-processes)
    *   [Upgrade Paths](#upgrade-paths)
    *   [Contact Channels](#contact-channels)
8.  [Appendices](#appendices)
    *   [Version History](#version-history)
    *   [Glossary](#glossary)
    *   [Compliance Documentation](#compliance-documentation)
    *   [Templates](#templates)
        *   [API Endpoint Template](#api-endpoint-template)
        *   [Error Code Template](#error-code-template)
        *   [User Story Template](#user-story-template)
        *   [Dependency Management Template](#dependency-management-template)

---

## 1. Project Overview

### Purpose & Target Audience

**Craft Pro** is a mobile-first, offline-capable productivity tool designed primarily for contractors and professionals in the construction and trades industries. Its core purpose is to streamline the process of creating, managing, and sharing job estimates, particularly by digitizing handwritten notes and providing AI-powered assistance.

The **target audience** includes:
*   General Contractors
*   Subcontractors (Plumbers, Electricians, Roofers, etc.)
*   Remodelers
*   Handymen
*   Field Technicians requiring on-site quoting

### Core Features List

*   **Authentication:** Secure user sign-up, login, password reset, and email verification via Firebase Authentication. Session persistence ensures users stay logged in.
*   **Estimate Management:** Create, view, update, and delete job estimates. Estimates are stored securely per user in Firestore.
*   **AI-Powered Estimate Processing:**
    *   **Image-to-Items:** Upload images of handwritten estimates; AI (Genkit + Gemini) extracts line items (OCR simulation + NLP). Includes image preprocessing (grayscale, normalization).
    *   **Voice-to-Items:** Record voice notes describing estimate items; AI transcribes (Whisper via Genkit - currently disabled due to package issues) and extracts structured items. Includes optional voice log storage for improvement.
    *   **Text-to-Items:** Extract structured line items directly from typed text input using AI.
    *   **Line Item Classification:** Basic AI classification of line items into MATERIAL, LABOR, or COST categories.
*   **Offline Capabilities:**
    *   **Firestore Persistence:** Seamless offline data access and modification using Firestore's built-in offline cache.
    *   **Encrypted Local Backup:** Secure local backups of critical data using AES-256 encryption via `crypto-js`.
    *   **Offline Task Queue:** Queues actions performed offline (e.g., creating an estimate) and syncs them automatically when connectivity is restored.
    *   **Offline Status Indicator:** Visual feedback to the user about the current network status.
*   **Client Management:** Create, view, edit, and delete client profiles. Link clients to specific estimates.
*   **Project Management (Basic):** Convert accepted estimates into projects. Track project status, tasks, and milestones. Includes basic timeline visualization placeholders.
*   **Local Project File Handling:** Import, view (PDF, DXF), and manage references to local project files using the File System Access API and IndexedDB. Manual sync to Firestore option.
*   **Estimate Templates:** Create, save, and reuse templates for common job types to accelerate estimate creation.
*   **Sharing & Export:**
    *   **QR Code Sharing:** Generate unique, encrypted QR codes linking to a public client approval page.
    *   **Client Approval Page:** A dedicated public page for clients to review, approve, or reject estimates, including signature capture.
    *   **PDF/Excel Export:** Export estimates to professional PDF documents or Excel spreadsheets with calculated totals.
*   **Stripe Integration:**
    *   **Subscription Billing:** Users can subscribe to premium features via Stripe Checkout.
    *   **Stripe Connect Onboarding:** Contractors can connect their Stripe accounts (Express) to potentially receive direct payments in the future. Includes webhook handling for account status updates.
*   **Multilingual Support:** User interface available in English and Spanish, managed via `i18next`. Includes a language switcher.
*   **Admin Features:**
    *   **Role Management:** Server-side functions to assign user roles (e.g., 'free', 'pro', 'admin').
    *   **Role-Based Access Control (RBAC):** UI elements and potentially routes restricted based on user roles.
*   **Scheduled Jobs (Firebase Functions):**
    *   **Auto Follow-Up Reminders:** Automatically send email reminders to clients for pending estimates based on user preferences.
    *   **Monthly Performance Reports:** Placeholder for generating and potentially emailing monthly performance summaries.
*   **External API Integrations:**
    *   **2050 Materials:** Search for sustainable building materials via API.
    *   **Material Price Sync:** Genkit flow to periodically sync material pricing data (from 2050 Materials or 1Build) into Firestore cache based on location.
*   **UI/UX:** Modern interface built with Next.js App Router, Tailwind CSS, and ShadCN UI components.

## 2. System Architecture

### Architecture Diagram Description

*   **Client-Side (Frontend):** A Next.js 15+ application utilizing the App Router for structure and routing. Built with React, TypeScript, Tailwind CSS, and ShadCN UI components. Handles user interaction, displays data, and interacts with backend services. Includes Progressive Web App (PWA) features for offline access and installability, leveraging Service Workers and caching strategies.
*   **Backend-as-a-Service (BaaS):** Firebase serves as the primary backend.
    *   *Firebase Authentication:* Manages user identity (signup, login, sessions, email verification, password reset).
    *   *Cloud Firestore:* NoSQL database for storing user data, estimates, clients, projects, templates, cached material prices, logs (errors, activity), and potentially user settings. Data is structured per user where applicable, enforced by security rules. Firestore's offline persistence is enabled for seamless offline data access.
    *   *Firebase Cloud Functions:* Hosts serverless functions for:
        *   Scheduled tasks (e.g., auto-reminders, monthly reports) triggered by Cloud Scheduler.
        *   Exposing Genkit flows securely as HTTPS callable functions.
        *   Handling Stripe webhooks.
        *   Performing administrative tasks (e.g., setting user roles).
    *   *Firebase Hosting:* Hosts the deployed Next.js application (static/SSR parts). Can be swapped with Vercel.
*   **AI Processing (Genkit):** An abstraction layer (likely running within Firebase Functions or a separate server environment managed by Genkit) that orchestrates AI tasks.
    *   *Google AI (Gemini Models):* Used for natural language processing tasks like extracting structured data from text/voice/images (OCR simulation) and potentially classification.
    *   *(Planned/Optional) OpenAI (Whisper):* Used for high-accuracy speech-to-text transcription (currently disabled due to package issues).*
    *   *Flows:* Defined workflows (e.g., `processEstimateImageFlow`, `processVoiceEstimateFlow`, `extractItemsFromTextFlow`, `syncMaterialsFlow`, `assignRoleFlow`, `projectReportFlow`) encapsulate specific AI operations and business logic.
*   **Payment Processing (Stripe):**
    *   *Stripe Checkout:* Secure, hosted payment pages for handling user subscriptions.
    *   *Stripe Connect:* Enables onboarding contractor accounts (Express) for potential future payout capabilities.
    *   *Stripe API:* Used server-side (API routes/Functions) to create checkout sessions, account links, and handle webhooks.
*   **External APIs:**
    *   *2050 Materials API:* Accessed via a dedicated Next.js API route (`/api/materials`) to search for sustainable materials. The API key is stored securely server-side.
    *   *(Potentially) 1Build API:* Previously used for material pricing (replaced by 2050 Materials).
    *   *(Potentially) Geocoding API (e.g., OpenStreetMap):* Used via an API route (`/api/reverse-geocode`) to get country/city from coordinates for location-aware features.

**Data Flow Example (Image Estimate Processing):**
1.  User uploads image via Next.js frontend.
2.  Frontend calls `processEstimateImage` server action (or an API route).
3.  Server action/API route invokes the `processEstimateImageFlow` Genkit flow.
4.  Genkit flow may call preprocessing functions (e.g., using `sharp`).
5.  Genkit flow sends image data (or preprocessed data) to Google AI (Gemini) via the Google AI plugin for OCR/NLP extraction.
6.  Gemini returns structured item data (JSON).
7.  Genkit flow validates the response against the Zod schema.
8.  Flow returns validated items (or error) to the server action/API route.
9.  Server action returns state to the frontend.
10. Frontend displays extracted items to the user.
11. User confirms/edits items and saves the estimate, which writes data to Firestore via the `estimate-service`.

### Component Breakdown

*   **Frontend (Next.js App):** User interface, state management (React Hooks/Context), routing, PWA features, client-side interactions, API calls.
*   **API Routes/Server Actions (Next.js):** Handle secure backend operations like Stripe interactions, calling Genkit flows (if not directly called from Functions), database writes requiring server logic.
*   **Firebase Auth:** User identity management.
*   **Firestore:** Primary data storage.
*   **Firebase Functions:** Serverless execution for scheduled tasks, Genkit flows, webhooks.
*   **Genkit:** AI workflow orchestration, interaction with AI models (Gemini).
*   **Stripe:** Payment processing and Connect platform.
*   **External Services:** 2050 Materials API, Geocoding API.

## 3. Technology Stack

| Category           | Technology/Service                                                                                                | Purpose                                                                      |
| :----------------- | :---------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| **Frontend**       | Next.js 15+ (App Router)                                                                                          | React framework for UI, routing, SSR/SSG                                     |
|                    | React 18+                                                                                                         | UI library                                                                   |
|                    | TypeScript                                                                                                        | Static typing for improved code quality and maintainability                |
|                    | Tailwind CSS                                                                                                      | Utility-first CSS framework for styling                                      |
|                    | ShadCN UI                                                                                                         | Reusable UI components built on Radix UI and Tailwind                        |
|                    | `react-hook-form`, `zod`                                                                                          | Form handling and validation                                                 |
|                    | `i18next`, `react-i18next`                                                                                        | Internationalization (Multilingual support)                                  |
|                    | `next-pwa` (`@ducanh2912/next-pwa`)                                                                               | Progressive Web App features (offline, installability)                       |
|                    | `react-pdf`, `@react-pdf/renderer`                                                                                | Client-side PDF viewing                                                      |
|                    | `dxf-viewer`, `three`                                                                                             | Client-side DXF file viewing                                                 |
|                    | `react-speech-recognition`                                                                                        | Client-side voice note transcription (Browser API)                           |
|                    | `qrcode.react`                                                                                                    | Generating QR codes client-side                                              |
|                    | `crypto-js`                                                                                                       | Client-side encryption/decryption (local backup, QR links)                   |
|                    | `Dexie.js`                                                                                                        | IndexedDB wrapper for local file metadata storage                            |
|                    | `File System Access API` (Browser)                                                                                | Interacting with local files directly                                        |
| **Backend**        | Firebase (BaaS)                                                                                                   | Authentication, Database, Serverless Functions, Hosting                      |
|                    | Node.js (Firebase Functions Runtime)                                                                              | Server-side JavaScript environment                                           |
| **Database**       | Cloud Firestore                                                                                                   | NoSQL document database (online/offline persistence)                         |
|                    | IndexedDB (via Dexie.js)                                                                                          | Client-side storage for file handles/metadata                                |
|                    | `localStorage`                                                                                                    | Client-side storage for sync queue, potentially encrypted backups            |
| **AI / GenAI**     | Genkit (`genkit`, `@genkit-ai/core`, `@genkit-ai/googleai`, `@genkit-ai/firebase`, `@genkit-ai/flow`, `@genkit-ai/next`) | AI workflow orchestration, Firebase integration, Next.js utilities             |
|                    | Google AI (Gemini Models)                                                                                         | Text generation, data extraction, potential classification                  |
|                    | *(Planned/Optional) OpenAI API (Whisper)*                                                                         | Speech-to-text transcription                                                 |
| **APIs & Services** | Stripe API                                                                                                        | Payment processing (Checkout, Connect)                                       |
|                    | 2050 Materials API                                                                                                | Sustainable material data                                                    |
|                    | OpenStreetMap Nominatim API                                                                                       | Reverse geocoding                                                            |
| **Image Proc.**    | `sharp` (Server-side)                                                                                             | Image preprocessing (resizing, grayscale, normalization)                     |
| **Exporting**      | `jspdf`, `jspdf-autotable`                                                                                        | Generating PDF documents                                                     |
|                    | `exceljs`, `file-saver`                                                                                           | Generating Excel (.xlsx) documents                                           |
| **CI/CD**          | GitHub Actions                                                                                                    | Automated builds, testing, and deployment                                    |
|                    | Vercel / Firebase Hosting                                                                                         | Deployment platforms                                                         |
| **Package Manager**| `pnpm`                                                                                                            | Fast, disk space-efficient package manager                                   |
| **Testing**        | Jest, `ts-jest`, `@types/jest`                                                                                    | Testing framework for unit and potentially integration/performance tests     |
|                    | `@testing-library/react` (Optional)                                                                               | Testing React components                                                     |
|                    | `genkit/testing`                                                                                                  | Testing Genkit flows                                                         |

## 4. Technical Specifications

### Data Model

The primary data storage is Cloud Firestore. Data is organized into top-level collections and user-specific subcollections.

*   **/users/{userId}:** Stores basic user profile information, Stripe details, and potentially aggregated settings.
    *   `email`: string
    *   `role`: string (`'free'`, `'pro'`, `'admin'`)
    *   `createdAt`: timestamp
    *   `stripeAccountId`: string (optional)
    *   `stripeStatus`: string (optional, e.g., `'verified'`, `'pending'`, `'action_required'`)
    *   `stripeCustomerId`: string (optional)
    *   `subscriptionStatus`: string (optional, e.g., `'active'`, `'canceled'`)
    *   `authProvider`: string (optional)
*   **/users/{userId}/estimates/{estimateId}:** Contains individual estimate details.
    *   `clientName`: string
    *   `clientId`: string (optional, reference to `/users/{userId}/clients/{clientId}`)
    *   `description`: string
    *   `items`: array (of `EstimateItem` maps - see `types/estimate-types.ts`)
        *   `id`: string (unique within the estimate)
        *   `type`: string (`'MATERIAL'`, `'LABOR'`, `'COST'`, `'UNKNOWN'`)
        *   `description`: string
        *   `quantity`: number | null
        *   `unitCost`: number | null
        *   `total`: number | null
    *   `total`: number (calculated sum of item totals)
    *   `status`: string (`'draft'`, `'sent'`, `'accepted'`, `'rejected'`)
    *   `createdAt`: timestamp
    *   `publicToken`: string (unique token for public sharing)
    *   `clientApproval`: map
        *   `status`: string (`'pending'`, `'approved'`, `'rejected'`)
        *   `approvedAt`: timestamp | null
        *   `clientName`: string | null
        *   `clientComment`: string | null
        *   `clientSignatureUrl`: string | null
    *   `lastRemindedAt`: timestamp | null
    *   `followUps`: map
        *   `enabled`: boolean
        *   `intervalDays`: number
*   **/users/{userId}/clients/{clientId}:** Stores information about the contractor's clients.
    *   `name`: string
    *   `company`: string (optional)
    *   `email`: string (optional)
    *   `phone`: string (optional)
    *   `address`: string (optional)
    *   `notes`: string (optional)
    *   `createdAt`: timestamp
    *   `lastContacted`: timestamp
    *   `linkedEstimates`: array (of estimate IDs)
*   **/users/{userId}/estimateTemplates/{templateId}:** Stores user-created estimate templates.
    *   `name`: string
    *   `items`: array (of `EstimateTemplateItem` maps - similar to `EstimateItem` but without `id` before saving)
    *   `createdAt`: timestamp
*   **/projects/{projectId}:** Stores details about projects, potentially converted from estimates.
    *   `name`: string
    *   `userId`: string (reference to the owner in `/users/{userId}`)
    *   `clientId`: string (optional, reference to `/users/{userId}/clients/{clientId}`)
    *   `estimateId`: string (optional, reference to original estimate)
    *   `status`: string (`'planning'`, `'execution'`, `'control'`, `'closed'`, `'archived'`)
    *   `startDate`: timestamp
    *   `endDate`: timestamp
    *   `createdAt`: timestamp
    *   `updatedAt`: timestamp
    *   `phases`: array (of maps `{ name: string, progress: number }`)
    *   `aiMetadata`: map (optional, for storing AI-generated insights)
*   **/projects/{projectId}/tasks/{taskId}:** Subcollection for project tasks.
    *   `name`: string
    *   `start`: timestamp
    *   `end`: timestamp
    *   `progress`: number (0-100)
    *   `dependencies`: array (of task IDs)
    *   `assignee`: string (optional, user ID)
    *   `createdAt`: timestamp
    *   `updatedAt`: timestamp
*   **/projects/{projectId}/milestones/{milestoneId}:** Subcollection for project milestones.
    *   `name`: string
    *   `dueDate`: timestamp
    *   `completed`: boolean
    *   `createdAt`: timestamp
    *   `updatedAt`: timestamp
*   **/materialCache/{locationId}:** Stores cached material pricing data, potentially keyed by country code or specific location string.
    *   `items`: array (of material maps from the source API, e.g., 2050 Materials)
    *   `updatedAt`: timestamp
    *   `sourceApi`: string (e.g., `'2050 Materials'`)
    *   `sourceLat`: number (optional)
    *   `sourceLng`: number (optional)
*   **/voiceLogs/{logId}:** (Optional, if voice logging enabled) Stores transcripts and potentially structured data for analysis.
    *   `userId`: string
    *   `timestamp`: timestamp
    *   `transcript`: string
    *   `structuredItems`: array (of `EstimateItem` maps)
    *   `audioMimeType`: string
    *   `processingError`: string | null
*   **/errorLogs/{logId}:** Stores application and API errors for debugging.
    *   `type`: string (e.g., `'stripe'`, `'firestore'`, `'genkit'`)
    *   `message`: string
    *   `stack`: string | null
    *   `userId`: string | null
    *   `context`: map (additional relevant data)
    *   `timestamp`: timestamp
*   **/activityLogs/{logId}:** Stores significant user or system actions (e.g., Stripe events, report generation).
    *   `userId`: string | null
    *   `service`: string (e.g., `'stripe'`, `'estimates'`, `'system'`)
    *   `action`: string (e.g., `'create_stripe_account_link'`, `'estimate_accepted'`)
    *   `timestamp`: timestamp
    *   `details`: map (context-specific details)
*   **/mail/{mailId}:** Used by the Firebase Trigger Email extension for sending emails (like reminders). Structure defined by the extension.

*(See relevant files in `src/types/` for detailed TypeScript interfaces like `Quote`, `EstimateItem`, `Client`, `Project`, etc.)*

### API Documentation

API endpoints are primarily handled via:
1.  **Next.js API Routes (`src/app/api/`):** Used for specific server-side tasks like Stripe interactions (`create-stripe-checkout`, `stripe/webhook`, `stripe/create-account-link`, `stripe/create-login-link`), material search (`materials`), geocoding (`reverse-geocode`), template suggestions (`templates`), and potentially AI processing wrappers (`voice-to-text`). Authentication is typically handled by verifying a Firebase ID token passed in the `Authorization: Bearer <token>` header.
2.  **Next.js Server Actions:** Used for form submissions directly interacting with server-side logic, like the client approval form (`src/app/actions/estimateActions.ts`). Authentication is implicitly handled.
3.  **Firebase Cloud Functions (HTTPS Callable):** Used to securely expose Genkit flows (`generateProjectReport`, `estimateMaterialCosts`). These handle authentication and input validation internally or via Firebase's `onCall` wrappers.

**(See [API Endpoint Template](#api-endpoint-template) in Appendices for documentation structure.)**

### Security Protocols

*   **Authentication:** Firebase Authentication (Email/Password) is the primary mechanism. Sessions are managed using Firebase's built-in persistence (local storage by default). Sensitive operations require users to be authenticated and verified (email).
*   **Authorization:**
    *   *Firestore Security Rules (`firestore.rules`):* Enforce data access control. Users can generally only read/write their own data (`request.auth.uid == userId`). Specific collections like `/projects` might have more complex rules based on ownership or membership. Admin roles (checked via custom claims `request.auth.token.role == 'admin'`) grant broader access. Public estimate access relies on validating a unique `publicToken`. Scheduled functions require specific rules allowing unauthenticated access (or access via service account).
    *   *Custom Claims:* Firebase custom claims are used to store user roles (`'free'`, `'pro'`, `'admin'`), set securely via server-side functions (`lib/admin/roles.ts`).
    *   *API/Function Authorization:* API routes and Cloud Functions verify Firebase ID tokens or use built-in authentication checks (`onCall`) to ensure requests originate from authenticated users. Role checks (`requireAdminRole`) are implemented server-side where necessary.
*   **Data Encryption:**
    *   *In Transit:* All communication between the client, Firebase, Stripe, and other APIs uses HTTPS (TLS/SSL).
    *   *At Rest (Firestore):* Firestore encrypts data at rest by default.
    *   *At Rest (Local):* Optional local backup feature uses AES-256 encryption (`crypto-js`) with a secret key (`NEXT_PUBLIC_ENCRYPTION_KEY`) stored in environment variables. **Note:** Storing this key client-side has security implications (see `lib/storage/backup.ts`). QR code link data is also encrypted using a separate secret (`NEXT_PUBLIC_QR_LINK_SECRET`).
*   **Input Validation:** Zod schemas (`lib/validation/schemas.ts`) are used for validating form inputs and potentially API request bodies/Genkit flow inputs.
*   **Rate Limiting:** Basic rate limiting is considered for the `/api/materials` route (placeholder implementation). Production environments should implement more robust rate limiting at the API gateway or function level.
*   **Secret Management:** API keys and secrets (Firebase Service Account, Stripe Secret Key, Google AI Key, Encryption Keys, 2050 Materials Key) are managed via environment variables (`.env.local` for development, secure environment variables/secrets management in production hosting and CI/CD). Keys intended only for server-side use are NOT prefixed with `NEXT_PUBLIC_`.
*   **Dependency Security:** Regular dependency updates (`pnpm update`) and security vulnerability scanning (e.g., `npm audit`, Snyk) are recommended.

### Performance Benchmarks

*   **Setup:** Performance tests are configured using Jest (`jest.config.js`), `ts-jest`, and environment variables (`.env.test`) for defining SLA thresholds (`PERF_SLA`) and sample sizes (`PERF_SAMPLE_SIZE`).
*   **Execution:** Tests target critical AI flows (e.g., `projectReportFlow`) using `genkit/testing`. A warmup step mitigates cold start effects. Tests run multiple samples and calculate average/max durations.
*   **CI Integration (`.github/workflows/performance.yml`):** A dedicated GitHub Actions workflow runs performance tests automatically on push/pull request events. It uses configurable environment variables for CI-specific thresholds. JUnit reports are generated for analysis.
*   **Monitoring:** Results can be optionally pushed to Google Cloud Monitoring (`src/lib/monitoring.ts` - requires GCP setup and permissions) for tracking performance trends over time.
*   **Current SLA (Example):** The `projectReportFlow` is tested against a default SLA (e.g., 2000ms locally, 3000ms in CI), configurable via environment variables.

## 5. User Guide

### Target Audience Paths

*   **Contractor/Primary User:** Focus on creating estimates (image, voice, text, templates), managing clients, converting estimates to projects, tracking projects (tasks/milestones), sharing estimates (QR code), and managing settings (profile, notifications, Stripe Connect).
*   **Client (Estimate Recipient):** Focus on accessing the public estimate approval page via QR code/link, reviewing estimate details, and approving/rejecting with optional comments and signature.
*   **Admin:** Focus on user management (role assignment), viewing aggregated reports/analytics, potentially managing system-wide settings or templates, and monitoring error logs.

### Installation Instructions

*   **Web Application (PWA):**
    1.  Navigate to the Craft Pro web app URL in a supported browser (Chrome, Edge, Safari on iOS).
    2.  Look for the "Install" icon in the address bar or the "Add to Home Screen" option in the browser menu.
    3.  Follow the prompts to install the app to your device (desktop or mobile).
    4.  The app can then be launched like a native application and will have offline capabilities.
*   **Development Environment:**
    1.  **Prerequisites:** Node.js (v20.x), pnpm (v8+), Git.
    2.  **Clone Repository:** `git clone <repository_url>`
    3.  **Install Dependencies:** `cd <repository_directory>` && `pnpm install`
    4.  **Setup Environment Variables:** Create a `.env.local` file in the project root. Copy the contents from `README.md` and replace placeholder values with your actual Firebase, Stripe, Google AI, Encryption, and API keys. **CRITICAL:** Ensure `NEXT_PUBLIC_FIREBASE_API_KEY` and other required keys are correctly set.
    5.  **Run Development Server:** `pnpm dev`
    6.  **Access App:** Open `http://localhost:9002` (or configured port) in your browser.
    7.  **(Optional) Firebase Emulators:** For local testing of Functions and Firestore, set up Firebase Emulators (`firebase init emulators`, `firebase emulators:start`) and configure the app to connect to them (handled partially by `firebase.json`, may require client-side config adjustments if not automatic).
    8.  **(Optional) Genkit Development:** Run `pnpm genkit:dev` in a separate terminal to start the Genkit development server for flow testing.
*   **Flutter Mobile App (Build from Source):**
    1.  **Prerequisites:** Flutter SDK (specified version, e.g., 3.19.0), Dart, Android Studio (for Android SDK/emulator), Xcode (for iOS build/simulator), CocoaPods (for iOS).
    2.  **Navigate to Flutter Directory:** `cd flutter_app` (assuming Flutter code is in a subfolder named `flutter_app`).
    3.  **Install Dependencies:** `flutter pub get`
    4.  **Configure Firebase:** Follow Firebase setup instructions for Flutter (add `google-services.json` for Android, `GoogleService-Info.plist` for iOS).
    5.  **Configure Environment:** Set up environment variables or a configuration mechanism within Flutter to access necessary API keys (e.g., Firebase client keys). **Avoid hardcoding keys.**
    6.  **Run on Device/Emulator:** `flutter run`

### Feature Usage Walkthroughs

*(Placeholders - These should be detailed steps with corresponding screenshots)*

*   **Creating an Estimate from Image:**
    1.  Navigate to "New Estimate" or the main Estimates page.
    2.  Click the "Upload Handwritten Estimate" button.
    3.  Select an image file.
    4.  Wait for AI processing. *(Screenshot: Processing indicator)*
    5.  Review extracted items in the table. *(Screenshot: Table with extracted items)*
    6.  Edit quantities, costs, descriptions as needed.
    7.  Add/remove items manually.
    8.  Assign a client (using Client Selector).
    9.  Enter estimate description.
    10. Click "Save Draft" or "Send Estimate". *(Screenshot: Final estimate form)*
*   **Using an Estimate Template:**
    1.  Navigate to "New Estimate".
    2.  Locate the "Use Existing Template" section. *(Screenshot: Template list)*
    3.  Select the desired template (e.g., "Bathroom Renovation").
    4.  Click "Use".
    5.  The items from the template will populate the estimate form. *(Screenshot: Form pre-filled)*
    6.  Modify items and details as needed.
    7.  Save or send the estimate.
*   **Client Approving an Estimate:**
    1.  Contractor generates and shares the QR code/link from the Estimate Card.
    2.  Client scans QR code or clicks link, opening the public approval page. *(Screenshot: Public page showing estimate details)*
    3.  Client reviews items and total.
    4.  Client optionally adds comments.
    5.  Client optionally signs in the signature pad area. *(Screenshot: Signature pad)*
    6.  Client clicks "Approve" or "Reject". *(Screenshot: Approve/Reject buttons)*
    7.  Confirmation message is displayed. *(Screenshot: Confirmation message)*
    8.  Estimate status updates in the contractor's dashboard.
*   **Connecting Stripe Account:**
    1.  Navigate to the "Settings" page.
    2.  Locate the "Payment Settings" section.
    3.  Click the "Connect Stripe Account" button. *(Screenshot: Settings page with button)*
    4.  A new window/tab opens redirecting to Stripe's secure onboarding flow. *(Screenshot: Stripe onboarding start page)*
    5.  Follow Stripe's instructions to create or connect an existing Express account.
    6.  Upon completion, user is redirected back to the Craft Pro settings page.
    7.  The status badge updates to "Verified" or indicates further action needed. *(Screenshot: Settings page showing "Verified" badge)*

### Troubleshooting Common Issues

*   **Firebase Login/Signup Errors (`auth/api-key-not-valid`, etc.):**
    *   **Cause:** Most often caused by incorrect or missing Firebase configuration environment variables in `.env.local`.
    *   **Solution:**
        1.  **Verify `.env.local`:** Double-check that all `NEXT_PUBLIC_FIREBASE_...` variables in your project root's `.env.local` file exactly match the configuration values from your Firebase project settings (General -> Your Apps -> Web App -> Config). Pay close attention to `NEXT_PUBLIC_FIREBASE_API_KEY`. Ensure there are no typos or extra spaces, and values are not placeholders.
        2.  **Restart Server:** **Crucially, stop (`Ctrl+C`) and restart (`pnpm dev`) your Next.js development server.** Next.js only reads `.env.local` on startup.
        3.  **Check Firebase Console:** Ensure the Email/Password sign-in provider is enabled in Firebase Authentication -> Sign-in method. Verify the API key is active and has no browser restrictions preventing access from `localhost`.
        4.  **Clear Cache:** Stop server, delete the `.next` folder, run `pnpm install`, restart server.
*   **QR Code Generation Failure:**
    *   **Cause:** Genkit flow error, missing `quoteId`, invalid quote data, Genkit/AI service unavailable.
    *   **Solution:** Check browser console and server logs (Genkit/Firebase Functions) for specific errors. Ensure the quote ID exists and the `generateClientAcceptancePageFlow` is running correctly. Verify `NEXT_PUBLIC_APP_URL` is set correctly for link generation.
*   **AI Estimate Processing Fails:**
    *   **Cause:** Poor image quality, complex handwriting, Genkit flow error, Google AI API key issue (`GOOGLE_AI_KEY` env var), AI service outage.
    *   **Solution:** Try a clearer image. Check server logs for Genkit/AI errors. Verify the `GOOGLE_AI_KEY` environment variable is correctly set server-side (e.g., in `.env.local` or hosting environment variables) and the Gemini API is enabled in Google Cloud.
*   **Stripe Connection/Onboarding Issues:**
    *   **Cause:** Incorrect Stripe API keys (`STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`), network issues, problems with the `/api/stripe/create-account-link` route, misconfigured Stripe account settings.
    *   **Solution:** Verify Stripe keys in `.env.local` and hosting environment variables. Check server logs for API route errors. Examine Stripe dashboard logs for specific API errors during account creation/linking. Ensure `NEXT_PUBLIC_APP_URL` is correct for redirects.
*   **Offline Data Not Syncing:**
    *   **Cause:** Network connectivity issues, Firestore rules blocking writes, errors in the sync queue processing function (`handleSyncTask`).
    *   **Solution:** Ensure network connection. Check browser console for errors related to Firestore or the sync queue (`localStorage` quota?). Verify Firestore rules allow writes for the authenticated user. Debug the `handleSyncTask` function for logic errors.
*   **Component Not Found / Module Not Found Errors:**
    *   **Cause:** Missing dependency installation, incorrect import path.
    *   **Solution:** Run `pnpm install` to ensure all dependencies are installed. Double-check the import path in the file mentioned in the error message, ensuring it correctly points to the component/module location. Pay attention to alias paths (e.g., `@/components/...`).
*   **`useFormStatus is not a function`:**
    *   **Cause:** Using `useFormStatus` outside a component rendered inside a `<form>`.
    *   **Solution:** Ensure the component calling `useFormStatus` (like `SubmitButton`) is placed *inside* the `<form>` tags it relates to.
*   **Type Errors (TypeScript):**
    *   **Cause:** Mismatched types between components, functions, or data structures.
    *   **Solution:** Carefully review the TypeScript error message and the types involved. Ensure data fetched from Firestore is correctly cast or validated against expected types (especially Timestamps). Update type definitions (`src/types/`) as needed.

### Keyboard Shortcuts Cheat Sheet

| Action          | Shortcut (Mac) | Shortcut (Windows/Linux) | Notes                                      |
| :-------------- | :------------- | :----------------------- | :----------------------------------------- |
| Toggle Sidebar  | `Cmd + B`      | `Ctrl + B`               | Works when dashboard layout is focused   |
| Save Estimate   | `Cmd + S`      | `Ctrl + S`               | *(Requires implementation in forms)*       |
| Add New Item    | `Cmd + Enter`  | `Ctrl + Enter`           | *(Requires implementation in item lists)* |
| Navigate Up     | `↑`            | `↑`                      | In lists/tables (standard browser behavior) |
| Navigate Down   | `↓`            | `↓`                      | In lists/tables (standard browser behavior) |
| Submit Form     | `Enter`        | `Enter`                  | In most forms (standard browser behavior) |
| *(Add more app-specific shortcuts here)* |                |                          |                                            |

## 6. Development Documentation

### Contribution Guidelines

1.  **Branching Strategy:** Use a feature-branch workflow (e.g., `feat/add-reporting`, `fix/login-bug`). Create branches off `main`. Submit Pull Requests (PRs) to `main`.
2.  **Code Style:** Follow existing code style (TypeScript, Prettier for formatting - configure if needed). Adhere to Next.js and React best practices (functional components, hooks, App Router). Use provided ShadCN UI components where appropriate.
3.  **Commits:** Write clear, concise commit messages following conventional commit format (e.g., `feat: Add client management UI`, `fix: Resolve Stripe webhook parsing error`).
4.  **Pull Requests:** Provide a clear description of the changes. Link to relevant issues. Ensure CI checks (linting, tests) pass before requesting a review. At least one approval is required for merging.
5.  **Testing:** Write unit tests (Jest) for new services, utilities, and critical logic. Consider integration tests for key flows (e.g., estimate creation, AI processing).
6.  **Dependencies:** Use `pnpm` for package management. Discuss adding new major dependencies before implementation. Keep dependencies updated.

### Testing Procedures

*   **Unit Tests:** Located in `src/__tests__` or alongside the component/module (`*.test.ts`). Run using `pnpm test`. Focus on testing individual functions, services, and utility logic in isolation. Mock external dependencies (Firebase, Stripe, AI APIs).
*   **Integration Tests:** (Optional, can be added later) Use a framework like Playwright or Cypress to test user flows across multiple components (e.g., creating an estimate from start to finish).
*   **Performance Tests:** Located in `src/__tests__` or a dedicated `tests/` directory (`*.perf.test.ts`). Run using `pnpm test:perf`. Benchmark critical flows (especially AI operations) against defined SLAs using multiple samples. See [Performance Benchmarks](#performance-benchmarks).
*   **Manual Testing:** Perform thorough manual testing for UI interactions, different user roles, offline scenarios, and across supported browsers/devices before merging major features.

### Deployment Strategy

*   **Environments:**
    *   *Development:* Local machine (`pnpm dev`). Connects to local emulators or Firebase dev project.
    *   *Staging (Optional):* Deployed to a separate Vercel/Firebase Hosting preview environment. Triggered by merges to a `staging` branch. Uses staging Firebase project and API keys.
    *   *Production:* Deployed to the live Vercel/Firebase Hosting environment. Triggered by merges to the `main` branch via GitHub Actions. Uses production Firebase project and API keys.
*   **CI/CD Pipeline (`.github/workflows/`):**
    *   `deploy.yml`: Builds the Next.js application and deploys it to Firebase Hosting on pushes to `main`. Includes steps for dependency installation, building, and deploying using `FirebaseExtended/action-hosting-deploy`. Uses production secrets.
    *   `flutter-mobile.yml`: Builds the Flutter application (Android AAB/APK, iOS IPA) on pushes to `main` (or specific Flutter paths). Uploads build artifacts to GitHub Actions.
    *   `performance.yml`: Runs Jest performance tests (`pnpm test:ci`) on pushes/PRs to `main`. Uploads JUnit results. Uses CI-specific secrets and environment variables.
*   **Rollbacks:** Utilize Vercel/Firebase Hosting deployment history for quick rollbacks if issues occur in production. Monitor deployments closely.

### Version Control Practices

*   **Repository:** Hosted on GitHub.
*   **Branching:** Feature-branch workflow based on `main`. Avoid direct pushes to `main`.
*   **Merging:** Use Pull Requests with mandatory checks (linting, tests) and at least one reviewer approval. Squash or rebase commits upon merging for a cleaner history.
*   **Tagging:** Tag releases using semantic versioning (e.g., `v1.0.0`, `v1.1.0`).
*   **.gitignore:** Ensure sensitive files (`.env.local`, `serviceAccountKey.json`, `.next/`, `node_modules/`, build artifacts) are excluded.

## 7. Maintenance & Support

### Monitoring Setup

*   **Frontend:** Vercel Analytics (if deployed on Vercel) or Google Analytics for usage tracking. Client-side error reporting (e.g., Sentry, LogRocket).
*   **Backend (Firebase):**
    *   *Cloud Functions Logs:* Monitor function execution, errors, and timings in the Google Cloud Console (Logging). Set up log-based alerts for critical errors.
    *   *Firestore Usage:* Monitor reads, writes, and deletes in the Firebase Console. Set budget alerts.
    *   *Firebase Authentication:* Monitor sign-up/sign-in rates and errors.
*   **API Routes/Server Actions (Next.js):** Implement logging within routes/actions. Use a logging service (e.g., Pino, Winston) or send logs to Google Cloud Logging. Monitor Vercel Function logs if deployed there.
*   **Performance:** Google Cloud Monitoring for custom AI performance metrics pushed from CI (`src/lib/monitoring.ts`). Track key user flow timings.
*   **Stripe:** Utilize the Stripe Dashboard for monitoring payments, subscriptions, disputes, and webhook success rates. Set up Stripe alerts for failed payments or potential fraud.
*   **Uptime:** Use an external uptime monitoring service (e.g., UptimeRobot, Better Uptime) to ping critical endpoints (frontend URL, key API routes).

### Backup/Recovery Processes

*   **Firestore:** Firebase provides automatic point-in-time recovery (PITR) capabilities (enable if needed) and allows manual/scheduled exports to Google Cloud Storage. Configure regular exports for critical data.
*   **Firebase Authentication:** User data is managed by Firebase; standard account recovery procedures (password reset) apply. Consider backup strategies if storing significant user profile data beyond basic auth info.
*   **Stripe Data:** Managed by Stripe; rely on Stripe's data redundancy and backup procedures.
*   **Local Encrypted Backup:** The client-side encryption feature provides a user-managed local backup. Educate users on its importance and limitations.
*   **Source Code:** Managed via Git repository on GitHub with regular backups.

### Upgrade Paths

*   **Dependencies:** Regularly review and update dependencies (`pnpm update`) to incorporate security patches and new features. Test thoroughly after updates. Use tools like Dependabot.
*   **Firebase SDKs:** Keep Firebase client and admin SDKs updated. Follow Firebase release notes for breaking changes.
*   **Next.js:** Upgrade Next.js versions following their official migration guides. Test compatibility with existing features and dependencies.
*   **Genkit:** Monitor Genkit releases for updates to core, plugins, and models. Test flows after upgrading.
*   **Database Schema:** Plan schema migrations carefully. Use versioning or migration scripts if significant changes are needed. Communicate changes if they affect API responses or client-side logic.

### Contact Channels

*   **End Users:**
    *   In-app feedback form (requires implementation).
    *   Support email: `support@craftpro.app` (Placeholder)
    *   Help documentation/FAQ section within the app/website.
*   **Developers/Internal:**
    *   GitHub Issues for bug tracking and feature requests.
    *   Dedicated communication channel (e.g., Slack, Discord).
    *   Email: `dev@craftpro.app` (Placeholder)
*   **Legal Inquiries:**
    *   Email: `legal@craftpro.app` (Placeholder)
    *   Address: [Provided in Terms of Use]

## 8. Appendices

### Version History

| Version | Date       | Key Changes                                                                                                                                                           |
| :------ | :--------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0.0   | [Date]     | Initial release: Core estimate creation (Image, Voice, Text), Auth, Offline Persistence, Basic Client/Project Management, QR Sharing, Stripe Subscription, Templates. |
| *(Future versions here)* |            |                                                                                                                                                       |

### Glossary

*   **AI:** Artificial Intelligence.
*   **API:** Application Programming Interface.
*   **AES-256:** Advanced Encryption Standard with a 256-bit key, a strong symmetric encryption algorithm.
*   **BaaS:** Backend-as-a-Service (e.g., Firebase).
*   **CI/CD:** Continuous Integration / Continuous Deployment.
*   **CORS:** Cross-Origin Resource Sharing.
*   **CRUD:** Create, Read, Update, Delete. Basic database operations.
*   **Data URI:** A URI scheme that provides a way to include data in-line in web pages as if they were external resources.
*   **DXF:** Drawing Exchange Format, a CAD file format.
*   **Environment Variables:** Variables configured outside the application code, used for secrets and configuration.
*   **Firebase:** A platform developed by Google for creating mobile and web applications.
*   **Firestore:** Firebase's NoSQL cloud database.
*   **Genkit:** A framework/tool for building AI-powered applications, used here for orchestrating flows with Gemini.
*   **Gemini:** Google's family of large language models.
*   **Git:** Distributed version control system.
*   **GitHub Actions:** CI/CD platform integrated with GitHub.
*   **HTTPS:** Hypertext Transfer Protocol Secure.
*   **IndexedDB:** A low-level API for client-side storage of significant amounts of structured data, including files/blobs.
*   **i18next:** Internationalization framework for JavaScript.
*   **Jest:** JavaScript testing framework.
*   **JWT:** JSON Web Token.
*   **LLM:** Large Language Model.
*   **MIME Type:** A standard that indicates the nature and format of a document, file, or assortment of bytes.
*   **Next.js:** A React framework for building server-rendered or statically generated web applications.
*   **NLP:** Natural Language Processing.
*   **NoSQL:** A database that does not use the tabular relations found in relational databases.
*   **OCR:** Optical Character Recognition.
*   **PWA:** Progressive Web App. A web application that can be installed and run like a native app.
*   **QR Code:** Quick Response code. A type of matrix barcode.
*   **RBAC:** Role-Based Access Control.
*   **React:** A JavaScript library for building user interfaces.
*   **SDK:** Software Development Kit.
*   **Server Action (Next.js):** Functions defined on the server that can be called directly from client components.
*   **ShadCN UI:** A collection of reusable UI components for React/Next.js.
*   **SLA:** Service Level Agreement. Defines expected performance or availability levels.
*   **Stripe:** Online payment processing platform.
*   **Stripe Connect:** Stripe feature for platforms to facilitate payments for third-party sellers/service providers.
*   **Tailwind CSS:** A utility-first CSS framework.
*   **Timestamp (Firestore):** A specific data type in Firestore for representing points in time.
*   **TLS/SSL:** Transport Layer Security / Secure Sockets Layer. Cryptographic protocols for secure communication.
*   **TypeScript:** A typed superset of JavaScript.
*   **UUID:** Universally Unique Identifier.
*   **Webhook:** An automated message sent from apps when something happens. Used by Stripe to notify the application about events.
*   **Zod:** TypeScript-first schema declaration and validation library.

### Compliance Documentation

*   **GDPR (General Data Protection Regulation):**
    *   *Data Minimization:* Collect only necessary user data (email for auth, potentially name/company for profile, payment info via Stripe). Optional features (voice logging, location) require explicit user consent.
    *   *User Rights:* Provide mechanisms for users to access, modify, and delete their personal data (requires implementation in user settings/profile).
    *   *Data Processing Agreements:* Ensure agreements are in place with third-party processors (Firebase, Stripe, Google AI, OpenAI).
    *   *Consent:* Obtain clear consent for processing personal data, especially for optional features and marketing communications (if any).
    *   *Data Storage Location:* Firebase/Google Cloud allows specifying data storage regions (consider EU regions like `europe-west1` for Functions/Firestore if targeting EU users heavily).
    *   *Data Breach Notification:* Procedures are in place to detect, report, and investigate personal data breaches as required by GDPR timelines.
    *   *Privacy Policy:* Clearly outlines data collection, usage, storage, and user rights.
*   **Accessibility (WCAG - Placeholder):**
    *   *Semantic HTML:* Use appropriate HTML tags (`<nav>`, `<main>`, `<button>`, `<h1>`, etc.).
    *   *ARIA Attributes:* Use ARIA roles and attributes where necessary to enhance screen reader compatibility (e.g., `aria-label`, `aria-describedby`).
    *   *Keyboard Navigation:* Ensure all interactive elements are focusable and operable via keyboard.
    *   *Color Contrast:* Adhere to WCAG contrast ratio guidelines for text and UI elements (check theme colors).
    *   *Image Alt Text:* Provide descriptive alt text for meaningful images (logo, icons with function).
    *   *(Further auditing and testing with accessibility tools like Axe or Lighthouse is recommended).*

### Templates

#### API Endpoint Template

```markdown
#### `[METHOD] /api/[path]`

**Description:** [Briefly describe the purpose of the endpoint.]

**Authentication:** [Required (e.g., Firebase ID Token via Bearer) / Optional / None]

**Authorization:** [Required Role (e.g., Admin, Authenticated User) / Specific Permissions]

**Request Body Schema (if applicable):**

```typescript
// Zod schema or TypeScript interface
{
  "parameterName": "type (e.g., string)", // Description
  "anotherParam": "number" // Description
}
```

**Query Parameters (if applicable):**

*   `paramName` (string, optional): Description.
*   `limit` (number, default: 10): Description.

**Success Response (200 OK):**

```json
{
  "status": "success",
  "data": {
    "key": "value"
  }
}
```

**Error Responses:**

*   **400 Bad Request:** Invalid input parameters.
    ```json
    { "error": "Invalid input: [Details]", "details": "[Zod error details, optional]" }
    ```
*   **401 Unauthorized:** Missing or invalid authentication token.
    ```json
    { "error": "Authentication required." }
    ```
*   **403 Forbidden:** User authenticated but lacks necessary permissions/role.
    ```json
    { "error": "Access denied." }
    ```
*   **500 Internal Server Error:** Unexpected server error.
    ```json
    { "error": "Internal server error occurred.", "details": "[Optional error message]" }
    ```

**Example Usage (curl):**

```bash
curl -X [METHOD] "[Your App URL]/api/[path]?paramName=value" \
     -H "Authorization: Bearer <Firebase_ID_Token>" \
     -H "Content-Type: application/json" \
     -d '{ "anotherParam": 123 }'
```
```

#### Error Code Template

| Code / Type          | HTTP Status | Message Template                                    | Description / Cause                                                                 | Resolution / User Action                                                                 |
| :------------------- | :---------- | :-------------------------------------------------- | :---------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| `auth/invalid-api-key` | 500         | Firebase Configuration Error: Invalid API Key.      | The `NEXT_PUBLIC_FIREBASE_API_KEY` is missing, incorrect, or server wasn't restarted. | Verify `.env.local`, restart dev server. Check Firebase console. See README.           |
| `auth/invalid-credential` | 401         | Invalid email or password.                          | User entered incorrect login details.                                             | Re-enter credentials carefully. Use "Forgot Password".                                   |
| `auth/email-not-verified` | 403         | Email verification required.                       | User logged in but hasn't clicked the verification link sent to their email.        | Check email (including spam), click link. Use "Resend Verification".                     |
| `permission-denied` (Firestore) | 403         | Access denied. Insufficient permissions.            | Firestore rules prevent the requested operation for the current user/role.        | Contact administrator if access is expected. Verify user role.                         |
| `stripe/card_error`  | 400/500     | Stripe Payment Error: [Specific message from Stripe] | Issue with the provided payment card (declined, expired, etc.).                   | Try a different payment method. Contact bank.                                            |
| `genkit/flow_failed` | 500         | AI Processing Error: [Flow Name] failed.            | Internal error within a Genkit flow (AI model issue, data parsing, etc.).       | Retry the operation. Check server logs for details. Contact support if persistent. |
| `config/missing_key` | 500         | Configuration Error: Missing [Key Name].            | A required environment variable is not set server-side.                           | Administrator needs to configure the environment variable.                             |
| `offline/sync_error` | -           | Sync Failed: Could not sync [Data Type].            | Network issue or server error prevented offline data from syncing.                | Ensure network connection. Changes will retry automatically. Check console for details. |
| *(Add more specific error types)* |             |                                                     |                                                                                     |                                                                                          |

#### User Story Template

**As a** [Type of User (e.g., Contractor, Client)],
**I want to** [Perform an Action (e.g., create an estimate from a photo)],
**So that** [Achieve a Goal/Benefit (e.g., I can quickly digitize my notes on-site)].

**Acceptance Criteria:**

*   Given [Initial Context], when [User Action], then [Expected Outcome].
*   *(Example)* Given I am on the "New Estimate" page, when I upload a valid image file and click "Process", then the system should display extracted line items within 10 seconds.
*   Error handling: Given I upload an invalid file type, when I click "Process", then an error message "Invalid file type" is displayed.
*   The extracted items should include description, quantity, and unit cost where identifiable.
*   The user can edit the extracted items before saving.

**Notes:**
*   [Any additional details, constraints, or technical considerations.]
*   Related Issue/Ticket: #[Issue Number]

#### Dependency Management Template

**Dependency Name:** `[Library Name]` (e.g., `react-pdf`)
**Version Used:** `[Current Version]` (e.g., `^9.1.0`)
**License:** `[License Type]` (e.g., `MIT`)
**Purpose:** [Briefly describe why this dependency is used in the project (e.g., "Client-side rendering of PDF documents").]
**Usage Location:** [List key components/modules where it's used (e.g., `src/components/PDFViewer.tsx`, `src/components/FileViewer.tsx`).]
**Alternatives Considered:** [Mention any alternatives evaluated and why this one was chosen (e.g., "pdf.js direct usage - more complex setup").]
**Potential Risks/Concerns:** [Note any known issues, performance concerns, browser compatibility limitations, or security implications (e.g., "Large bundle size impact", "Requires specific worker setup").]
**Maintenance:** [How is this dependency updated? (e.g., "Via Dependabot", "Manual review quarterly").]

---
*This documentation should be treated as a living document and updated regularly as the Craft Pro application evolves.*
