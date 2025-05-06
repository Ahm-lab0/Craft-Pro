# Craft Pro - Privacy Policy

**Effective Date:** [Current Date]
**Last Updated:** [Current Date]

## 1. Introduction

Welcome to Craft Pro ("we", "our", "us"). We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile and web application (the "App"). Please read this privacy policy carefully. If you do not agree with the terms of this privacy policy, please do not access the application.

We reserve the right to make changes to this Privacy Policy at any time and for any reason. We will alert you about any changes by updating the "Last Updated" date of this Privacy Policy. You are encouraged to periodically review this Privacy Policy to stay informed of updates.

## 2. Collection of Your Information

We may collect information about you in a variety of ways. The information we may collect via the App depends on the content and materials you use, and includes:

**Personal Data:**
Personally identifiable information, such as your name and email address, that you voluntarily give to us when you register with the App. You are under no obligation to provide us with personal information of any kind, however your refusal to do so may prevent you from using certain features of the App.

**Derivative Data:**
Information our servers automatically collect when you access the App, such as your IP address, your browser type, your operating system, your access times, and the pages you have viewed directly before and after accessing the App. If you are using our mobile application, this information may also include your device name and type, your operating system, your phone number, your country, your likes and replies to a post, and other interactions with the application and other users via server log files, as well as any other information you choose to provide. *(Adjust based on actual data collected)*

**Financial Data:**
Financial information, such as data related to your payment method (e.g., valid credit card number, card brand, expiration date) that we may collect when you purchase, order, return, exchange, or request information about our services from the App. We store only very limited, if any, financial information that we collect. Otherwise, all financial information is stored by our payment processor, **Stripe**, and you are encouraged to review their privacy policy and contact them directly for responses to your questions. See [Stripe's Privacy Policy](https://stripe.com/privacy).

**Firebase Data:**
We utilize Firebase services (Authentication, Firestore, Cloud Functions) provided by Google. Firebase may collect usage data and technical information as described in [Google's Privacy Policy](https://policies.google.com/privacy) and the [Firebase Privacy and Security documentation](https://firebase.google.com/support/privacy).

**Data from Estimates and Projects:**
Information you provide when creating estimates, clients, or projects, including descriptions, line items (quantities, costs), client details (name, contact info if entered), project details (names, dates, status), and any associated notes. This data is stored primarily within your user-specific area in Cloud Firestore.

**Image and Voice Data (Optional Features):**
*   *Images:* If you use the image upload feature for estimates, the image data is sent to our backend (potentially processed by Genkit/Google AI) for analysis. We do not permanently store the original images unless necessary for debugging or explicit user consent for model improvement.
*   *Voice Data:* If you use the voice input feature and have **explicitly enabled** voice logging in your settings, audio recordings (or transcripts thereof) and extracted structured data may be stored securely for analytics and AI model improvement purposes. You can disable this logging at any time in the App settings. If logging is disabled, audio data is processed for transcription/extraction but not persistently stored by us after processing. *(Transcription via Whisper is currently disabled)*.

**Geo-Location Information:**
We may request access or permission to and track location-based information from your mobile device or browser, either continuously or while you are using the App, to provide location-based services (like geotagging estimates or fetching location-specific material prices). If you wish to change our access or permissions, you may do so in your device's or browser's settings.

**Mobile Device Access:**
We may request access or permission to certain features from your mobile device, including your mobile device's microphone (for voice input) and storage (if saving files locally). If you wish to change our access or permissions, you may do so in your device's settings.

**Data From Third Parties:**
Information from third parties, such as personal information or network friends, if you connect your account to the third party and grant the App permission to access this information. *(Specify if applicable, e.g., "Sign in with Google")*

## 3. Use of Your Information

Having accurate information about you permits us to provide you with a smooth, efficient, and customized experience. Specifically, we may use information collected about you via the App to:

*   Create and manage your account.
*   Process payments and subscriptions (via Stripe).
*   Provide the core functionality of estimate creation and management.
*   Enable AI features (image/voice/text processing for estimates).
*   Facilitate sharing and client approval of estimates.
*   Enable offline data access and synchronization.
*   Provide optional encrypted local backups.
*   Generate performance reports and reminders (based on user settings).
*   Respond to customer service requests and support needs.
*   Monitor and analyze usage and trends to improve your experience with the App.
*   Notify you of updates to the App or relevant account activity.
*   Perform other business activities as needed.
*   *(Optional)* If voice logging is enabled, use anonymized or aggregated voice data to improve our AI models and transcription accuracy.

## 4. Disclosure of Your Information

We may share information we have collected about you in certain situations. Your information may be disclosed as follows:

**By Law or to Protect Rights:**
If we believe the release of information about you is necessary to respond to legal process, to investigate or remedy potential violations of our policies, or to protect the rights, property, and safety of others, we may share your information as permitted or required by any applicable law, rule, or regulation.

**Third-Party Service Providers:**
We may share your information with third parties that perform services for us or on our behalf, including payment processing (Stripe), data analysis, email delivery (potentially via Firebase extensions or other services), hosting services (Firebase Hosting/Vercel, Google Cloud), customer service, and AI model providers (Google AI, potentially OpenAI). We require these third parties to use your information only for the purposes for which it was disclosed to them and in accordance with this Privacy Policy.

**Business Transfers:**
If we reorganize or sell all or a portion of our assets, undergo a merger, or are acquired by another entity, we may transfer your information to the successor entity.

**With Your Consent:**
We may disclose your personal information for any other purpose with your consent.

**We do not sell your personal information.**

## 5. Tracking Technologies

We may use cookies, web beacons, tracking pixels, and other tracking technologies on the App to help customize the App and improve your experience. When you access the App, your personal information is not collected through the use of tracking technology. Most browsers are set to accept cookies by default. You can remove or reject cookies, but be aware that such action could affect the availability and functionality of the App (especially authentication sessions).

*(Add details about specific analytics services like Google Analytics if used).*

## 6. Security of Your Information

We use administrative, technical, and physical security measures to help protect your personal information. This includes:
*   **Encryption:** Data encryption in transit (HTTPS/TLS) and at rest (Firestore default, optional local AES-256).
*   **Access Controls:** Firebase Authentication and Firestore Security Rules limit data access based on user identity and role.
*   **Secure Infrastructure:** Utilizing cloud providers like Google Cloud/Firebase and Vercel with their inherent security practices.
*   **Secure Payment Processing:** Relying on Stripe for handling sensitive payment information (PCI-DSS compliant).

While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable, and no method of data transmission can be guaranteed against any interception or other type of misuse.

## 7. Data Storage and Retention

Your primary application data (estimates, clients, projects) is stored in Google Cloud Firestore. We will retain your information for as long as your account is active or as needed to provide you services, comply with our legal obligations, resolve disputes, and enforce our agreements. You can request deletion of your account and associated data (see "Your Rights" below). Optional local backups are stored solely on your device.

## 8. Your Rights (GDPR, CCPA/CPRA, etc.)

Depending on your jurisdiction, you may have the following rights regarding your personal information:

*   **Right to Access/Know:** Request copies of your personal information.
*   **Right to Rectification/Correct:** Request correction of inaccurate personal information.
*   **Right to Erasure/Delete:** Request deletion of your personal information, subject to legal or contractual retention requirements.
*   **Right to Restrict Processing:** Request limitation of how we process your data under certain conditions.
*   **Right to Data Portability:** Request transfer of your data to another service in a structured format (where applicable).
*   **Right to Object:** Object to processing based on legitimate interests or for direct marketing.
*   **Right to Opt-Out (Sale/Sharing - CCPA/CPRA):** Opt-out of the "sale" or "sharing" of your personal information (Craft Pro does not currently sell data).
*   **Right to Limit Use of Sensitive Personal Information (CPRA):** Limit use of sensitive data if collected beyond necessary service provision.

To exercise these rights, please contact us using the contact information provided below. We will respond to your request within the time frame required by applicable law.

## 9. Policy for Children

We do not knowingly solicit information from or market to children under the age of 13 (or higher age threshold depending on jurisdiction). If you become aware of any data we have collected from children under the relevant age, please contact us using the contact information provided below.

## 10. Controls for Do-Not-Track Features

Most web browsers and some mobile operating systems include a Do-Not-Track (“DNT”) feature or setting you can activate to signal your privacy preference not to have data about your online browsing activities monitored and collected. We do not currently respond to DNT browser signals or any other mechanism that automatically communicates your choice not to be tracked online.

## 11. Contact Us

If you have questions or comments about this Privacy Policy, please contact us at:

Email: `legal@craftpro.app`
Address: [Helene-Meier-Str.10, 06844 Dessau, Deutschland]

---
