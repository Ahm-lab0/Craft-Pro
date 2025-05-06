## `[METHOD] /api/[path]`

**(e.g., `POST /api/estimates`)**

**Description:**
[Provide a clear, concise description of what this endpoint does. What is its primary purpose?]

**Authentication:**
[Specify the required authentication level. Examples:]
*   Required: Firebase ID Token (Bearer)
*   Optional
*   None (Public Endpoint - Use with caution)

**Authorization:**
[Specify the required user role or permission level. Examples:]
*   Role: Admin
*   Role: Contractor
*   Role: Authenticated User
*   Resource-specific (e.g., User must own the estimate)

**Request:**

*   **Headers:**
    *   `Authorization: Bearer <Firebase_ID_Token>` (If Authentication is Required)
    *   `Content-Type: application/json` (If Request Body is JSON)
*   **Body Schema (if applicable):**
    [Describe the expected request body format. Use a code block with TypeScript interface or Zod schema.]

    ```typescript
    // Example Zod Schema
    const CreateEstimateSchema = z.object({
      clientName: z.string().min(1),
      description: z.string().optional(),
      items: z.array(EstimateItemSchema).min(1)
    });
    ```

    ```json
    // Example JSON Body
    {
      "clientName": "Example Client Inc.",
      "items": [
        { "type": "MATERIAL", "description": "Wood", "quantity": 10, "unitCost": 5.50 }
      ]
    }
    ```
*   **Query Parameters (if applicable):**
    *   `paramName` (`type`, required/optional, default: `value`): [Description of the parameter.]
    *   `limit` (`number`, optional, default: `20`): Limits the number of results returned.

**Response:**

*   **Success (200 OK / 201 Created):**
    [Describe the successful response format. Use a code block.]

    ```json
    // Example Success Response (200 OK for GET)
    {
      "status": "success",
      "data": [
        { "id": "est_123", "clientName": "...", "total": 150.00 },
        { "id": "est_456", "clientName": "...", "total": 300.00 }
      ]
    }
    ```

    ```json
    // Example Success Response (201 Created for POST)
    {
      "status": "created",
      "data": {
        "id": "est_789" // ID of the newly created resource
      }
    }
    ```

*   **Error Responses:**
    *   **400 Bad Request:** Invalid input provided in the request body or query parameters.
        ```json
        {
          "error": "Invalid input",
          "details": "[Description of the validation error, potentially Zod issues]"
        }
        ```
    *   **401 Unauthorized:** Missing, invalid, or expired authentication token.
        ```json
        { "error": "Authentication required." }
        ```
    *   **403 Forbidden:** User is authenticated but lacks the necessary permissions/role for this action.
        ```json
        { "error": "Access denied. Insufficient permissions." }
        ```
    *   **404 Not Found:** The requested resource (e.g., specific estimate ID) was not found.
        ```json
        { "error": "Resource not found." }
        ```
    *   **500 Internal Server Error:** An unexpected error occurred on the server.
        ```json
        { "error": "Internal server error.", "details": "[Optional specific error message]" }
        ```

**Example Usage (curl):**

```bash
# Example for a POST request
curl -X POST "[Your App URL]/api/[path]" \
     -H "Authorization: Bearer <Firebase_ID_Token>" \
     -H "Content-Type: application/json" \
     -d '{
       "clientName": "Test Client",
       "items": [{"type": "LABOR", "description": "Install", "quantity": 8, "unitCost": 75}]
     }'

# Example for a GET request with query params
curl -X GET "[Your App URL]/api/[path]?status=sent&limit=5" \
     -H "Authorization: Bearer <Firebase_ID_Token>"
```

**Notes:**
*   [Any additional information, rate limiting details, specific constraints, or implementation notes.]
*   [Link to relevant Zod schemas or type definitions.]
