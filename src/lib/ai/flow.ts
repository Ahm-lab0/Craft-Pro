
'use server';
/**
 * @fileOverview Defines the Genkit flow for processing handwritten estimates.
 *
 * - processEstimate - The main server action function to handle estimate processing with useFormState.
 * - EstimateItem - Type for a validated estimate line item.
 * - ProcessEstimateOutput - Type for the output of the server action.
 */

import { z } from 'zod';
import { ai } from '@/ai/ai-instance'; // Use the central AI instance
import { convertImageToDataUri } from '@/lib/utils'; // Import utility

// Define the schema for a single estimate line item (internal)
const EstimateItemSchema = z.object({
  id: z.string().describe("A unique identifier for the line item."),
  type: z.enum(['MATERIAL', 'LABOR', 'COST']).describe("The type of the line item (Material, Labor, or Other Cost)."),
  description: z.string().describe("The description of the item or service."),
  quantity: z.number().optional().describe("The quantity of the item (if specified)."),
  unitCost: z.number().optional().describe("The cost per unit of the item (if specified)."),
  total: z.number().optional().describe("The total cost for this line item (if specified).")
});
export type EstimateItem = z.infer<typeof EstimateItemSchema>;


// Define the input schema for the useFormState server action (internal)
const ProcessEstimateInputSchema = z.instanceof(FormData);
// Export only the type for external use if needed, although FormData is standard
// export type ProcessEstimateInput = z.infer<typeof ProcessEstimateInputSchema>;

// Define the output schema for the useFormState server action (internal)
const ProcessEstimateOutputSchema = z.object({
    items: z.array(EstimateItemSchema).describe('The validated line items extracted from the estimate.'),
    error: z.string().nullable().describe('Any error message encountered during processing.'),
});
// Export only the type for external use (required by useFormState)
export type ProcessEstimateOutput = z.infer<typeof ProcessEstimateOutputSchema>;


// --- Placeholder Functions ---

/**
 * Placeholder for OCR processing. Takes an image data URI and returns structured data.
 * In a real implementation, this would involve a Genkit call to a multimodal model
 * or an external OCR service.
 * @param imageDataUri The image data URI of the estimate.
 * @returns A promise resolving to the raw extracted data (structure depends on OCR).
 */
async function runOCRProcessing(imageDataUri: string): Promise<unknown> {
  console.log("Running OCR processing placeholder...");
  // Simulate OCR result
  const mockOcrResult = [
    { description: "Drywall Sheets (4x8)", quantity_text: "10", price_text: "$15.50 each" },
    { description: "Joint Compound", quantity: 2, unit: "bucket", price_total: 30.00 },
    { description: "Labor - Installation", hours: 16, rate: "$50/hr" },
    { description: "Paint - White", quantity: "1", unit: "gallon", cost: "$40" },
    { description: "Permit Fee", total_cost: 150 },
  ];
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1500));
  console.log("OCR Placeholder finished.");
  // TODO: Add actual Genkit call here using imageDataUri
  // Example (conceptual):
  // const response = await ai.generate({
  //   model: geminiProVision, // Or appropriate vision model
  //   prompt: [
  //     { text: 'Extract line items from this estimate image.' },
  //     { media: { url: imageDataUri } },
  //   ],
  //   output: { schema: z.any() } // Define expected OCR output schema
  // });
  // return response.output();
  return mockOcrResult; // Return placeholder data
}

/**
 * Placeholder for validating and structuring OCR results against the EstimateItemSchema.
 * In a real implementation, this might involve another Genkit prompt or complex logic.
 * @param processedData Raw data from OCR processing.
 * @returns A promise resolving to an array of validated EstimateItems.
 */
async function validateEstimateItems(processedData: unknown): Promise<EstimateItem[]> {
    console.log("Validating estimate items placeholder...");
    if (!Array.isArray(processedData)) {
        throw new Error("OCR processing did not return an array.");
    }

    const validatedItems: EstimateItem[] = processedData.map((item: any, index: number) => {
        let type: EstimateItem['type'] = 'COST';
        if (typeof item.description === 'string') {
            const lowerDesc = item.description.toLowerCase();
            if (lowerDesc.includes('labor')) type = 'LABOR';
            else if (lowerDesc.includes('material') || lowerDesc.includes('sheet') || lowerDesc.includes('paint') || lowerDesc.includes('compound')) type = 'MATERIAL';
        }
        const quantity = parseInt(item.quantity || item.quantity_text || '1', 10) || undefined;
        const unitCostStr = (item.unitCost || item.price_text || item.rate || item.cost || '').replace(/[^0-9.]/g, '');
        const unitCost = parseFloat(unitCostStr) || undefined;
        const totalCostStr = (item.total || item.total_cost || item.price_total || '').toString().replace(/[^0-9.]/g, '');
        let total = parseFloat(totalCostStr) || undefined;
        if (!total && quantity && unitCost) total = quantity * unitCost;

        const validatedItem: EstimateItem = {
            id: `item-${Date.now()}-${index}`,
            type: type,
            description: item.description || 'Unknown Item',
            quantity: quantity,
            unitCost: unitCost,
            total: total,
        };
        try {
            // Use the internal schema for parsing
            return EstimateItemSchema.parse(validatedItem);
        } catch (e) {
            console.warn(`Failed to validate item ${index}:`, item, e);
            // Create a placeholder error item - ensure it conforms to the schema minimally
            return {
                 id: `error-${Date.now()}-${index}`,
                 type: 'COST',
                 description: `Invalid Item (Validation Failed): ${item.description || 'Unknown'}`,
                 quantity: undefined,
                 unitCost: undefined,
                 total: undefined,
            };
        }
    }).filter(item => item.id.startsWith('item-')); // Filter out items that failed validation severely

    console.log("Validation Placeholder finished.");
    // TODO: Add actual Genkit validation logic if needed
    return validatedItems;
}


// --- Genkit Flow Definition ---

// Define the input schema specifically for the Genkit flow internal logic
const FlowInputSchema = z.object({
    imageDataUri: z
        .string()
        .describe(
            "A photo of the handwritten estimate, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
        ),
});

// Define the Genkit flow itself (internal)
const processEstimateFlow = ai.defineFlow<
    typeof FlowInputSchema, // Flow takes the data URI
    typeof ProcessEstimateOutputSchema // Flow returns items + error status (uses internal schema)
>(
    {
        name: 'processEstimateFlowInternal',
        inputSchema: FlowInputSchema,
        outputSchema: ProcessEstimateOutputSchema, // Use internal schema
    },
    async (input) => {
        try {
            // 1. Run OCR Processing
            const ocrResult = await runOCRProcessing(input.imageDataUri);

            // 2. Validate and Structure Items
            const validatedItems = await validateEstimateItems(ocrResult);

            // Return successful result matching internal schema
            return {
                items: validatedItems,
                error: null,
            };
        } catch (error: any) {
            console.error('Error in processEstimateFlow:', error);
            // Return error within the defined output schema
            return {
                items: [],
                error: error.message || 'An internal error occurred during estimate processing.',
            };
        }
    }
);


// --- Server Action Function ---

/**
 * Exported async function compatible with 'use server' and useFormState.
 * It handles the FormData, converts the image, calls the Genkit flow,
 * and returns the state expected by the form hook.
 */
export async function processEstimate(
    prevState: ProcessEstimateOutput, // Uses exported type
    formData: FormData
): Promise<ProcessEstimateOutput> { // Return type uses exported type
    const imageFile = formData.get('image') as File | null;

    if (!imageFile || imageFile.size === 0) {
        return { items: [], error: 'No image file provided or file is empty.' };
    }

    try {
        // Convert the image file to a data URI for the flow
        const imageDataUri = await convertImageToDataUri(imageFile);

        // Call the Genkit flow with the data URI
        const result = await processEstimateFlow({ imageDataUri });

        // The flow's output structure matches ProcessEstimateOutput, so return it directly
        return result;

    } catch (error: any) {
        console.error('Error processing estimate form:', error);
        // Ensure the returned error shape matches ProcessEstimateOutput type
        return { items: [], error: error.message || 'Failed to process estimate due to an unexpected error.' };
    }
}
