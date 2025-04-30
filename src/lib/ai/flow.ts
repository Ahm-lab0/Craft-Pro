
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
  quantity: z.number().optional().nullable().describe("The quantity of the item (if specified)."), // Allow null
  unitCost: z.number().optional().nullable().describe("The cost per unit of the item (if specified)."), // Allow null
  total: z.number().optional().nullable().describe("The total cost for this line item (if specified).") // Allow null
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
  console.log("Running OCR processing placeholder for image starting with:", imageDataUri.substring(0, 50) + "...");
  // Simulate OCR result
  const mockOcrResult = [
    { description: "Drywall Sheets (4x8)", quantity_text: "10", price_text: "$15.50 each" },
    { description: "Joint Compound", quantity: 2, unit: "bucket", price_total: 30.00 },
    { description: "Labor - Installation", hours: "16", rate: "$50/hr" }, // Hours as string
    { description: "Paint - White", quantity: "1", unit: "gallon", cost: "$40" },
    { description: "Permit Fee", total_cost: 150 },
    { description: "Screws", quantity_text: null, price_total: 12.50 }, // Null quantity
    { description: "Tape", quantity_text: "5 rolls", price_text: null }, // Null price
    { description: "Malformed Item" } // Missing values
  ];
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1500));
  console.log("OCR Placeholder finished. Raw result:", mockOcrResult);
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
        console.error("Validation Error: OCR processing did not return an array. Received:", typeof processedData);
        throw new Error("OCR processing did not return an array.");
    }

    const validatedItemsPromises = processedData.map(async (item: any, index: number): Promise<EstimateItem | null> => {
        try {
            let type: EstimateItem['type'] = 'COST'; // Default type
            const description = item?.description ?? `Unknown Item ${index + 1}`; // Default description

            if (typeof description === 'string') {
                const lowerDesc = description.toLowerCase();
                if (lowerDesc.includes('labor') || lowerDesc.includes('install')) type = 'LABOR';
                else if (lowerDesc.includes('material') || lowerDesc.includes('sheet') || lowerDesc.includes('paint') || lowerDesc.includes('compound') || lowerDesc.includes('screw') || lowerDesc.includes('tape')) type = 'MATERIAL';
            }

            // Safely parse quantity
            const quantityStr = String(item?.quantity ?? item?.quantity_text ?? item?.hours ?? '');
            const quantityMatch = quantityStr.match(/^[0-9]+/); // Extract leading numbers
            const quantity = quantityMatch ? parseInt(quantityMatch[0], 10) : null;

            // Safely parse unit cost
            const unitCostStrSource = String(item?.unitCost ?? item?.price_text ?? item?.rate ?? item?.cost ?? '');
            const unitCostStr = unitCostStrSource.replace(/[^0-9.]/g, ''); // Remove non-numeric chars except dot
            const unitCost = unitCostStr ? parseFloat(unitCostStr) : null;

            // Safely parse total
            const totalCostStrSource = String(item?.total ?? item?.total_cost ?? item?.price_total ?? '');
            const totalCostStr = totalCostStrSource.replace(/[^0-9.]/g, ''); // Remove non-numeric chars except dot
            let total = totalCostStr ? parseFloat(totalCostStr) : null;

            // Calculate total if missing and possible
            if (total === null && quantity !== null && unitCost !== null) {
                total = quantity * unitCost;
            }

            const rawItemData: Omit<EstimateItem, 'id'> = {
                type: type,
                description: description,
                quantity: quantity,
                unitCost: unitCost,
                total: total,
            };

            // Use Zod schema to parse and validate the constructed object
             const validationResult = await EstimateItemSchema.omit({ id: true }).safeParseAsync(rawItemData);

             if (validationResult.success) {
                return {
                    id: `item-${Date.now()}-${index}`,
                    ...validationResult.data,
                 };
            } else {
                console.warn(`Validation Failed for item ${index}:`, validationResult.error.errors, "Raw Data:", item);
                // Return null for items that fail validation
                return null;
            }
        } catch (e) {
            console.error(`Unexpected Error during validation of item ${index}:`, e, "Raw Data:", item);
            // Return null for items that cause unexpected errors
            return null;
        }
    });

    // Wait for all validation promises to resolve and filter out nulls
    const resolvedItems = await Promise.all(validatedItemsPromises);
    const finalValidatedItems = resolvedItems.filter((item): item is EstimateItem => item !== null);

    console.log(`Validation Placeholder finished. Successfully validated ${finalValidatedItems.length} items.`);
    return finalValidatedItems;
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

    // Basic MIME type check
    if (!imageFile.type.startsWith('image/')) {
       return { items: [], error: 'Invalid file type. Please upload an image.' };
    }

    try {
        console.log(`Processing image: ${imageFile.name}, Size: ${imageFile.size}, Type: ${imageFile.type}`);
        // Convert the image file to a data URI for the flow
        const imageDataUri = await convertImageToDataUri(imageFile);

        // Call the Genkit flow with the data URI
        const result = await processEstimateFlow({ imageDataUri });
        console.log("Genkit flow result:", result);

        // The flow's output structure matches ProcessEstimateOutput, so return it directly
        return result;

    } catch (error: any) {
        console.error('Error processing estimate form:', error);
        // Ensure the returned error shape matches ProcessEstimateOutput type
        return { items: [], error: error.message || 'Failed to process estimate due to an unexpected error.' };
    }
}
