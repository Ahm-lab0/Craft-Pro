## User Story: [Concise Story Title]

**As a** [Type of User (e.g., Contractor, Client, Admin)],
**I want to** [Perform an Action (e.g., quickly create an estimate by uploading a photo of my handwritten notes)],
**So that** [Achieve a Goal/Benefit (e.g., I can save time and reduce manual data entry on the job site)].

---

**Acceptance Criteria:**

*   **Scenario 1:** [Describe a specific scenario]
    *   Given [Initial context or precondition (e.g., I am logged in and on the 'New Estimate' page)]
    *   When [I perform a specific action (e.g., I select a valid JPEG image containing handwritten estimate items via the 'Upload Estimate' button and click 'Process')]
    *   Then [Expected outcome 1 (e.g., the system should display a processing indicator)]
    *   And [Expected outcome 2 (e.g., within 15 seconds, a table containing extracted line items (description, quantity, unit cost) should be displayed)]
    *   And [Expected outcome 3 (e.g., I should be able to edit the extracted items in the table)]

*   **Scenario 2:** [Describe another scenario, e.g., error handling]
    *   Given [Initial context]
    *   When [I perform an action leading to an error (e.g., I upload a non-image file)]
    *   Then [Expected error outcome (e.g., an error message 'Invalid file type. Please upload an image.' should be displayed)]

*   **Scenario 3:** [Describe edge case or alternative flow]
    *   Given [...]
    *   When [...]
    *   Then [...]

*(Add more scenarios as needed to cover different success paths, error conditions, and edge cases.)*

---

**Notes / Details:**

*   **UI/UX Considerations:** [Any specific UI elements, design mockups (link), or user experience notes relevant to this story? (e.g., "Display a confidence score next to extracted items.")]
*   **Technical Constraints:** [Any technical limitations, dependencies, or specific technologies to use? (e.g., "Must use Genkit Gemini flow for extraction.", "Requires Firestore offline persistence.")]
*   **Performance Requirements:** [Any specific performance goals? (e.g., "Image processing should complete within 15 seconds on average.")]
*   **Security Considerations:** [Any security aspects to consider? (e.g., "Ensure uploaded images are scanned for malware.", "Validate user permissions before saving.")]
*   **Open Questions:** [List any unresolved questions requiring clarification.]

---

**Related Items:**

*   **Epic:** [Link to parent Epic, if applicable]
*   **Related Issues/Tickets:** #[Issue Number(s)]
*   **Design Mockups:** [Link to Figma, Sketch, etc.]

---
