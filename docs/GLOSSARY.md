# Craft Pro - Glossary of Terms

This glossary defines technical terms and concepts used within the Craft Pro application and its documentation.

---

*   **AI (Artificial Intelligence):** The simulation of human intelligence processes by computer systems, used in Craft Pro for tasks like data extraction from images and voice.
*   **API (Application Programming Interface):** A set of rules and protocols that allows different software applications to communicate with each other. Craft Pro uses APIs for Firebase, Stripe, Google AI, 2050 Materials, etc.
*   **AES-256 (Advanced Encryption Standard):** A strong, widely-used symmetric encryption algorithm used for securing the local backup feature.
*   **App Router (Next.js):** The file-system based routing system introduced in Next.js 13+, used by Craft Pro for organizing pages and layouts.
*   **Authentication:** The process of verifying the identity of a user (e.g., via email/password login). Handled by Firebase Authentication.
*   **Authorization:** The process of determining whether an authenticated user has permission to access a specific resource or perform an action. Handled by Firestore Security Rules and custom claims.
*   **BaaS (Backend-as-a-Service):** A cloud computing model where backend services (like databases, authentication, functions) are provided as a service (e.g., Firebase).
*   **CI/CD (Continuous Integration / Continuous Deployment):** Automation practices for frequently merging code changes (CI) and automatically deploying them to production (CD). Handled by GitHub Actions.
*   **Client Approval:** The feature allowing end-clients to approve or reject estimates via a unique, secure link/QR code.
*   **Cloud Firestore:** Firebase's scalable NoSQL cloud database used for storing application data.
*   **Cloud Functions (Firebase):** Serverless compute service that allows running backend code in response to events or HTTP requests without managing servers. Used for scheduled tasks, webhooks, and exposing Genkit flows.
*   **Component (React/Next.js):** A reusable piece of UI code.
*   **CORS (Cross-Origin Resource Sharing):** A browser security feature that restricts web pages from making requests to a different domain than the one that served the page. Requires configuration for APIs accessed cross-origin.
*   **CRUD:** Acronym for Create, Read, Update, Delete – the fundamental operations for persistent storage.
*   **Custom Claims (Firebase Auth):** Custom attributes attached to a user's ID token, used here primarily for storing user roles (`admin`, `pro`, etc.) to implement RBAC. Set server-side.
*   **Data URI:** A URI scheme that allows embedding small files (like images) directly into documents (HTML, CSS) as text strings, often encoded in Base64.
*   **Dexie.js:** A JavaScript wrapper library that simplifies working with IndexedDB for client-side database storage.
*   **DXF (Drawing Exchange Format):** A CAD data file format developed by Autodesk.
*   **Environment Variables:** Variables whose values are set outside the application code (e.g., in `.env` files or hosting provider settings), typically used for configuration and secrets like API keys. Variables prefixed with `NEXT_PUBLIC_` are accessible client-side.
*   **Estimate Template:** A pre-defined set of line items for common job types that users can save and reuse.
*   **Firebase:** A comprehensive mobile and web application development platform provided by Google.
*   **File System Access API:** A browser API allowing web applications to directly read, write, and manage files on the user's local device with their permission.
*   **Firestore Security Rules:** Rules defined in Firestore to control data access based on user authentication, roles (custom claims), and data properties.
*   **Flow (Genkit):** A defined sequence of operations, often involving AI model calls and business logic, orchestrated by Genkit.
*   **Genkit:** An open-source framework from Google for building production-ready AI-powered features and applications.
*   **Gemini:** Google's family of large language models (LLMs) used for various AI tasks.
*   **Git:** A distributed version control system used for tracking changes in source code.
*   **GitHub Actions:** A CI/CD platform integrated with GitHub repositories for automating workflows like building, testing, and deploying applications.
*   **HTTPS (Hypertext Transfer Protocol Secure):** The secure version of HTTP, encrypting communication between the client and server using TLS/SSL.
*   **i18next:** An internationalization (i18n) framework for JavaScript applications, used for multilingual support.
*   **IndexedDB:** A low-level browser API for client-side storage of large amounts of structured data, including files.
*   **Jest:** A popular JavaScript testing framework used for unit and potentially performance tests.
*   **JSON (JavaScript Object Notation):** A lightweight data-interchange format.
*   **JWT (JSON Web Token):** An open standard for securely transmitting information between parties as a JSON object, often used for authentication tokens. Firebase ID tokens are JWTs.
*   **Line Item:** A single entry in an estimate detailing a specific material, labor cost, or other expense.
*   **LLM (Large Language Model):** A type of AI model trained on vast amounts of text data, capable of understanding and generating human-like text (e.g., Gemini).
*   **Local-First:** An application architecture approach where the primary data store is on the user's device, allowing offline functionality, with synchronization to the cloud being secondary.
*   **localStorage:** A browser storage mechanism for key-value pairs (strings), limited in size (typically 5-10MB). Used here for the offline sync queue.
*   **Middleware (Next.js):** Code that runs before a request is completed, allowing modification of the response or request based on certain conditions (e.g., authentication checks).
*   **MIME Type:** A standard identifier for file formats on the internet (e.g., `image/jpeg`, `application/pdf`).
*   **NLP (Natural Language Processing):** A field of AI focused on enabling computers to understand, interpret, and generate human language.
*   **NoSQL:** A database that provides a mechanism for storage and retrieval of data modeled in means other than the tabular relations used in relational databases.
*   **OCR (Optical Character Recognition):** The process of converting images of typed, handwritten, or printed text into machine-encoded text.
*   **Offline Persistence (Firestore):** Firestore's ability to cache data locally and allow read/write operations even when the device is offline, automatically synchronizing changes when connectivity returns.
*   **pnpm:** A fast, disk space-efficient package manager for Node.js projects.
*   **PWA (Progressive Web App):** A web application built using modern web technologies that can be installed on a user's device and offers features like offline access and push notifications, behaving similarly to a native app.
*   **QR Code (Quick Response code):** A type of two-dimensional barcode used here for sharing links to the client estimate approval page.
*   **RBAC (Role-Based Access Control):** An authorization strategy where access permissions are assigned based on user roles (e.g., admin, contractor, client).
*   **React:** A popular JavaScript library for building user interfaces.
*   **React Hook Form:** A library for managing form state and validation in React applications.
*   **Server Action (Next.js):** A function defined on the server within a Next.js application that can be securely called directly from client components, simplifying form submissions and data mutations.
*   **Service Worker:** A script that runs in the background, separate from a web page, enabling features like push notifications, background sync, and offline caching (used by PWAs).
*   **ShadCN UI:** A collection of accessible and customizable UI components built using Radix UI and Tailwind CSS for React/Next.js applications.
*   **Sharp:** A high-performance Node.js image processing library used server-side for preprocessing images before AI analysis.
*   **SLA (Service Level Agreement):** A commitment between a service provider and a client, often defining performance standards (e.g., API response time). Used here in the context of performance testing benchmarks.
*   **Stripe:** An online payment processing platform used for subscription billing and potentially direct payments.
*   **Stripe Checkout:** Stripe's prebuilt, secure payment page for handling online transactions.
*   **Stripe Connect:** A Stripe product allowing platforms (like Craft Pro) to facilitate payments and onboarding for third-party users (like contractors). "Express" is a type of Connect account with a Stripe-hosted onboarding flow.
*   **SWR (Stale-While-Revalidate):** A React Hooks library for data fetching, providing features like caching, revalidation, and focus tracking.
*   **Tailwind CSS:** A utility-first CSS framework for rapidly building custom user interfaces.
*   **Timestamp (Firestore):** A specific data type within Firestore representing a particular point in time, crucial for ordering and conflict resolution.
*   **TLS/SSL (Transport Layer Security / Secure Sockets Layer):** Cryptographic protocols designed to provide secure communication over a computer network. HTTPS uses TLS/SSL.
*   **Toast Notification:** A small, non-modal notification pop-up typically used to provide brief feedback to the user (e.g., "Estimate Saved").
*   **Token (Firebase ID Token):** A JWT issued by Firebase Authentication upon successful login, containing user identity information and custom claims, used to authenticate requests to backend services.
*   **TypeScript:** A programming language developed by Microsoft that adds static typing with optional type annotations to JavaScript.
*   **UUID (Universally Unique Identifier):** A 128-bit identifier used to uniquely identify information in computer systems. Used for generating unique IDs for documents or tokens.
*   **Vercel:** A cloud platform for deploying frontend applications and serverless functions, commonly used with Next.js.
*   **Webhook:** An HTTP callback triggered by an event in one system (e.g., Stripe) that sends data to another system (e.g., Craft Pro's API route) in real-time.
*   **Zod:** A TypeScript-first schema declaration and validation library used for ensuring data integrity.

---
