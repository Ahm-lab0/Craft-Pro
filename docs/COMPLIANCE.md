# Craft Pro - Compliance Documentation

**Version:** 1.0.0
**Last Updated:** [Current Date]

This document outlines Craft Pro's approach to compliance with relevant data privacy regulations and accessibility standards.

---

**Table of Contents**

1.  [Data Privacy Compliance](#data-privacy-compliance)
    *   [GDPR (General Data Protection Regulation)](#gdpr-general-data-protection-regulation)
    *   [PIPEDA (Personal Information Protection and Electronic Documents Act - Canada)](#pipeda-personal-information-protection-and-electronic-documents-act---canada)
    *   [Privacy Act 1988 (Australia)](#privacy-act-1988-australia)
    *   [CCPA/CPRA (California Consumer Privacy Act / California Privacy Rights Act)](#ccpacpra-california-consumer-privacy-act--california-privacy-rights-act)
    *   [General Privacy Principles](#general-privacy-principles)
2.  [Accessibility Compliance](#accessibility-compliance)
    *   [WCAG (Web Content Accessibility Guidelines)](#wcag-web-content-accessibility-guidelines)
    *   [Current Status & Ongoing Efforts](#current-status--ongoing-efforts)
3.  [Legal & Terms](#legal--terms)

---

## 1. Data Privacy Compliance

Craft Pro is committed to protecting user privacy and complying with applicable data protection regulations. Our approach incorporates principles from major regulations like GDPR, PIPEDA, the Australian Privacy Act, and CCPA/CPRA.

### GDPR (General Data Protection Regulation)

Applicable to users in the European Union/European Economic Area.

*   **Lawful Basis for Processing:** Data processing is primarily based on:
    *   *Contractual Necessity:* Processing necessary for providing the core services defined in the Terms of Use (e.g., storing estimates, user authentication).
    *   *Consent:* Obtained for optional features involving personal data (e.g., optional voice log storage for analytics, potentially marketing communications if implemented). Consent is explicit and can be withdrawn.
*   **Data Minimization:** We strive to collect only the personal data necessary for the app's functionality (e.g., email for authentication, user-provided estimate/client data, payment info processed by Stripe).
*   **User Rights:** Users have the right to access, rectify, erase ("right to be forgotten"), restrict processing, and port their personal data. Mechanisms for exercising these rights will be provided through user account settings or support channels (requires implementation).
*   **Data Security:** Data is encrypted in transit (HTTPS) and at rest (Firestore default encryption, optional local AES-256 backup). Access controls are enforced via Firestore Security Rules and Firebase Authentication.
*   **Data Processing Agreements (DPAs):** We rely on DPAs provided by our subprocessors (Google Cloud/Firebase, Stripe, potentially OpenAI).
*   **Data Storage Location:** Firebase services allow for region selection. Consideration is given to storing primary data for EU users within EU regions where feasible (`europe-west1` configured for Cloud Functions).
*   **Data Breach Notification:** Procedures are in place to detect, report, and investigate personal data breaches as required by GDPR timelines.
*   **Privacy Policy:** A detailed [Privacy Policy](./PRIVACY_POLICY.md) outlines data collection, usage, storage practices, user rights, and contact information.

### PIPEDA (Personal Information Protection and Electronic Documents Act - Canada)

Applicable to the collection, use, and disclosure of personal information in the course of commercial activities in Canada.

*   **Accountability:** Craft Pro is responsible for personal information under its control.
*   **Identifying Purposes:** The purposes for collecting personal information are identified before or at the time of collection (primarily for app functionality, authentication, billing, optional analytics).
*   **Consent:** Knowledge and consent are required for the collection, use, or disclosure of personal information, except where inappropriate (e.g., legal investigations). Consent is obtained for account creation and optional features.
*   **Limiting Collection:** Collection is limited to information necessary for identified purposes.
*   **Limiting Use, Disclosure, and Retention:** Personal information is not used or disclosed for purposes other than those for which it was collected, except with consent or as required by law. Retention follows necessary periods for business or legal requirements.
*   **Accuracy:** Personal information is kept as accurate, complete, and up-to-date as necessary for the purposes for which it is to be used. Users can update their profile information.
*   **Safeguards:** Security safeguards appropriate to the sensitivity of the information are employed (encryption, access controls).
*   **Openness:** Information about policies and practices relating to the management of personal information is made readily available (via Privacy Policy and Terms of Use).
*   **Individual Access:** Upon request, users are informed of the existence, use, and disclosure of their personal information and given access to that information. Users can challenge accuracy and completeness.
*   **Challenging Compliance:** Users can address challenges concerning compliance with the above principles to the designated individual accountable for compliance.

### Privacy Act 1988 (Australia)

Governs the handling of personal information by Australian government agencies and many private sector organizations.

*   **Australian Privacy Principles (APPs):** Craft Pro endeavors to adhere to the APPs, including:
    *   *Open and transparent management:* Clear Privacy Policy.
    *   *Anonymity and pseudonymity:* Considered where practical, but generally not feasible for core authenticated features.
    *   *Collection of solicited personal information:* Collection is limited and for necessary purposes.
    *   *Dealing with unsolicited personal information:* Procedures to handle appropriately.
    *   *Notification of collection:* Purposes disclosed via Privacy Policy/Terms.
    *   *Use or disclosure:* Limited to primary purpose or related secondary purposes where expected, or with consent/as required by law.
    *   *Direct marketing:* (If applicable) Requires opt-out mechanisms.
    *   *Cross-border disclosure:* Addressed via subprocessors' compliance (Google Cloud, Stripe).
    *   *Adoption, use or disclosure of government related identifiers:* Not applicable unless required by law.
    *   *Quality of personal information:* Strive for accuracy; users can update profiles.
    *   *Security of personal information:* Employ reasonable security measures (encryption, access controls).
    *   *Access to personal information:* Provide mechanisms for users to request access.
    *   *Correction of personal information:* Provide mechanisms for users to request corrections.

### CCPA/CPRA (California Consumer Privacy Act / California Privacy Rights Act)

Applicable to California residents.

*   **Right to Know:** Users can request information about the categories and specific pieces of personal information collected, sources, purposes, and third parties shared with.
*   **Right to Delete:** Users can request the deletion of their personal information, subject to certain exceptions.
*   **Right to Opt-Out (Sale/Sharing):** Craft Pro does not "sell" personal information in the traditional sense. If "sharing" for cross-context behavioral advertising were implemented (currently not planned), an opt-out mechanism would be provided.
*   **Right to Correct:** Users can request the correction of inaccurate personal information.
*   **Right to Limit Use of Sensitive Personal Information:** (If applicable) Users can limit the use and disclosure of sensitive personal information (e.g., precise geolocation, if collected beyond core functionality) to that necessary for providing the services.
*   **Non-Discrimination:** Users will not be discriminated against for exercising their CCPA/CPRA rights.
*   **Notice at Collection:** Information about data collection practices is provided in the Privacy Policy.

### General Privacy Principles

*   **Transparency:** Clearly communicate data practices through the Privacy Policy and Terms of Use.
*   **Purpose Limitation:** Use data only for the purposes disclosed to the user.
*   **Security:** Implement appropriate technical and organizational measures to protect user data.
*   **User Control:** Provide users with control over their data and preferences where feasible (e.g., notification settings, optional feature consent).

## 2. Accessibility Compliance

### WCAG (Web Content Accessibility Guidelines)

Craft Pro aims to adhere to WCAG 2.1 Level AA guidelines to ensure the application is usable by people with a wide range of disabilities.

*   **Perceivable:**
    *   *Text Alternatives:* Provide text alternatives (e.g., `alt` text) for non-text content where appropriate (logos, functional icons).
    *   *Adaptable:* Use semantic HTML to allow content to be presented in different ways (e.g., simplified layout) without losing information.
    *   *Distinguishable:* Ensure sufficient color contrast between text and background (checked via theme design). Provide controls for audio/video if implemented. Avoid relying solely on color to convey information.
*   **Operable:**
    *   *Keyboard Accessible:* All interactive elements (buttons, links, form inputs) are navigable and operable using a keyboard. Focus indicators (`ring` utility) are used.
    *   *Enough Time:* Avoid timed interactions where possible, or provide controls to extend time limits.
    *   *Seizures and Physical Reactions:* Avoid content that flashes more than three times per second.
    *   *Navigable:* Provide clear ways to navigate, find content, and determine where the user is (e.g., breadcrumbs if applicable, clear headings, logical focus order).
*   **Understandable:**
    *   *Readable:* Text content is readable and understandable. Language attributes are set (`lang="en"`).
    *   *Predictable:* Web pages appear and operate in predictable ways. Consistent navigation and UI patterns are used.
    *   *Input Assistance:* Help users avoid and correct mistakes. Form validation messages (`react-hook-form`, Zod) are provided. Labels (`<Label>`) are associated with inputs.
*   **Robust:**
    *   *Compatible:* Maximize compatibility with current and future user agents, including assistive technologies. Use valid HTML and standard component practices (ShadCN UI is built with accessibility in mind). ARIA attributes are used where needed (e.g., `aria-label`, `aria-expanded`).

### Current Status & Ongoing Efforts

*   **Foundation:** Utilizing ShadCN UI provides a strong foundation as its components are built with accessibility considerations based on Radix UI.
*   **Testing:** Regular testing using browser developer tools, keyboard navigation, and automated accessibility checkers (e.g., Axe DevTools, Lighthouse) is part of the development workflow. Manual testing with screen readers (e.g., NVDA, VoiceOver) is planned for key user flows.
*   **Improvements:** Accessibility is an ongoing effort. Identified issues are tracked and prioritized for remediation in future updates. Feedback regarding accessibility barriers is welcomed.

## 3. Legal & Terms

*   **Terms of Use:** Governs the use of the Craft Pro application. Available at [/terms-of-service](./TERMS_OF_SERVICE.md).
*   **Privacy Policy:** Details how user data is collected, used, stored, and protected. Available at [/privacy-policy](./PRIVACY_POLICY.md).

Users are required to accept the Terms of Use during the sign-up process. Links to both documents are available in the application footer and settings page.

---
