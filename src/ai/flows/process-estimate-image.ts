'use server';
/**
 * @fileOverview Defines the Genkit flow for processing handwritten estimate images.
 *
 * - processEstimateImage - The main server action function to handle image-based estimate processing with useActionState.
 * - EstimateItemSchema - Zod schema for a validated estimate line item.
 * - EstimateItem - Type for a validated estimate line item.
 * - ProcessEstimateImageOutput - Type for the output of the server action.
 */

import { z } from 'zod';
import { ai } from '@/ai/ai-instance'; // Use the central AI instance
import { convertImageToDataUri } from '@/lib/utils'; // Import utility

// Define the schema for a single estimate line item (Export for reuse)
export const EstimateItemSchema = z.object({
  id: z.string().describe("A unique identifier for the line item."),
  type: z.enum(['MATERIAL', 'LABOR', 'COST', 'UNKNOWN']).describe("The type of the line item (Material, Labor, Other Cost, or Unknown)."), // Added UNKNOWN
  description: z.string().describe("The description of the item or service."),
  quantity: z.number().optional().nullable().describe("The quantity of the item (if specified)."), // Allow null
  unitCost: z.number().optional().nullable().describe("The cost per unit of the item (if specified)."), // Allow null
  total: z.number().optional().nullable().describe("The total cost for this line item (if specified or calculable).") // Allow null
});
export type EstimateItem = z.infer<typeof EstimateItemSchema>;


// Define the input schema for the useFormState server action
const ProcessEstimateImageInputSchema = z.instanceof(FormData);

// Define the output schema for the useFormState server action (Export for reuse)
export const ProcessEstimateOutputSchema = z.object({
    items: z.array(EstimateItemSchema).describe('The validated line items extracted from the estimate.'),
    error: z.string().nullable().describe('Any error message encountered during processing.'),
});
export type ProcessEstimateOutput = z.infer<typeof ProcessEstimateOutputSchema>;


// --- Placeholder Functions (Specific to Image Processing) ---

/**
 * Placeholder for OCR processing on an image.
 * @param imageDataUri The image data URI of the estimate.
 * @returns A promise resolving to the raw extracted data.
 */
async function runOCRProcessingForImage(imageDataUri: string): Promise<unknown> {
  console.log("[Image Flow] Running OCR processing placeholder for image starting with:", imageDataUri.substring(0, 50) + "...");
  // Simulate OCR result from image
  const mockOcrResult = [
    { description: "Drywall Sheets (4x8)", quantity_text: "10", price_text: "$15.50 each" },
    { description: "Joint Compound", quantity: 2, unit: "bucket", price_total: 30.00 },
    { description: "Labor - Installation", hours: "16", rate: "$50/hr" },
    { description: "Paint - White", quantity: "1", unit: "gallon", cost: "$40" },
    { description: "Permit Fee", total_cost: 150 },
    { description: "Screws", quantity_text: null, price_total: 12.50 },
    { description: "Tape", quantity_text: "5 rolls", price_text: null },
    { description: "Malformed Item" }
  ];
  await new Promise(resolve => setTimeout(resolve, 1500));
  console.log("[Image Flow] OCR Placeholder finished. Raw result:", mockOcrResult);
  // TODO: Replace with actual Genkit call using imageDataUri
  return mockOcrResult;
}

/**
 * Placeholder for validating and structuring OCR results from an image.
 * @param processedData Raw data from OCR processing.
 * @returns A promise resolving to an array of validated EstimateItems.
 */
async function validateEstimateItemsFromImage(processedData: unknown): Promise<EstimateItem[]> {
    console.log("[Image Flow] Validating estimate items from image placeholder...");
    if (!Array.isArray(processedData)) {
        console.error("[Image Flow] Validation Error: OCR processing did not return an array. Received:", typeof processedData);
        throw new Error("OCR processing did not return an array.");
    }

     // Similar validation logic as before, potentially adjusted for image OCR nuances
     const validatedItemsPromises = processedData.map(async (item: any, index: number): Promise<EstimateItem | null> => {
        try {
            let type: EstimateItem['type'] = 'UNKNOWN'; // Default type
            const description = item?.description ?? `Unknown Item ${index + 1}`;

            // Basic classification (could be replaced by a dedicated classification flow)
             if (typeof description === 'string') {
                const lowerDesc = description.toLowerCase();
                if (lowerDesc.includes('labor') || lowerDesc.includes('install')) type = 'LABOR';
                else if (lowerDesc.includes('material') || lowerDesc.includes('sheet') || lowerDesc.includes('paint') || lowerDesc.includes('compound') || lowerDesc.includes('screw') || lowerDesc.includes('tape')) type = 'MATERIAL';
                else if (lowerDesc.includes('permit') || lowerDesc.includes('fee') || lowerDesc.includes('tax')) type = 'COST';
            }

            const quantityStr = String(item?.quantity ?? item?.quantity_text ?? item?.hours ?? '');
            const quantityMatch = quantityStr.match(/^[0-9]+/);
            const quantity = quantityMatch ? parseInt(quantityMatch[0], 10) : null;

            const unitCostStrSource = String(item?.unitCost ?? item?.price_text ?? item?.rate ?? item?.cost ?? '');
            const unitCostStr = unitCostStrSource.replace(/[^0-9.]/g, '');
            const unitCost = unitCostStr ? parseFloat(unitCostStr) : null;

            const totalCostStrSource = String(item?.total ?? item?.total_cost ?? item?.price_total ?? '');
            const totalCostStr = totalCostStrSource.replace(/[^0-9.]/g, '');
            let total = totalCostStr ? parseFloat(totalCostStr) : null;

            if (total === null && quantity !== null && unitCost !== null) {
                total = quantity * unitCost;
            }

            const rawItemData = { type, description, quantity, unitCost, total };

             const validationResult = await EstimateItemSchema.omit({ id: true }).safeParseAsync(rawItemData);

             if (validationResult.success) {
                return {
                    id: `item-${Date.now()}-${index}`, // Generate unique ID
                    ...validationResult.data,
                 };
            } else {
                console.warn(`[Image Flow] Validation Failed for item ${index}:`, validationResult.error.errors, "Raw Data:", item);
                return null;
            }
        } catch (e) {
            console.error(`[Image Flow] Unexpected Error during validation of item ${index}:`, e, "Raw Data:", item);
            return null;
        }
    });

    const resolvedItems = await Promise.all(validatedItemsPromises);
    const finalValidatedItems = resolvedItems.filter((item): item is EstimateItem => item !== null);

    console.log(`[Image Flow] Validation Placeholder finished. Successfully validated ${finalValidatedItems.length} items.`);
    return finalValidatedItems;
}


// --- Genkit Flow Definition (Image Processing) ---

const FlowInputSchema = z.object({
    imageDataUri: z
        .string()
        .describe(
            "A photo of the handwritten estimate, as a data URI."
        ),
});

const processEstimateImageFlow = ai.defineFlow<
    typeof FlowInputSchema,
    typeof ProcessEstimateOutputSchema
>(
    {
        name: 'processEstimateImageFlow', // Renamed flow
        inputSchema: FlowInputSchema,
        outputSchema: ProcessEstimateOutputSchema,
    },
    async (input) => {
        try {
            // 1. Run OCR Processing on Image
            const ocrResult = await runOCRProcessingForImage(input.imageDataUri);

            // 2. Validate and Structure Items from Image OCR
            const validatedItems = await validateEstimateItemsFromImage(ocrResult);

            return { items: validatedItems, error: null };
        } catch (error: any) {
            console.error('Error in processEstimateImageFlow:', error);
            return { items: [], error: error.message || 'An internal error occurred during image estimate processing.' };
        }
    }
);


// --- Server Action Function (Image Processing) ---

/**
 * Exported async function compatible with 'use server' and useFormState for image uploads.
 */
export async function processEstimateImage(
    prevState: ProcessEstimateOutput,
    formData: FormData
): Promise<ProcessEstimateOutput> {
    const imageFile = formData.get('image') as File | null;

    if (!imageFile || imageFile.size === 0) {
        return { items: [], error: 'No image file provided or file is empty.' };
    }
    if (!imageFile.type.startsWith('image/')) {
       return { items: [], error: 'Invalid file type. Please upload an image.' };
    }

    try {
        console.log(`[Image Flow] Processing image: ${imageFile.name}, Size: ${imageFile.size}, Type: ${imageFile.type}`);
        const imageDataUri = await convertImageToDataUri(imageFile);
        const result = await processEstimateImageFlow({ imageDataUri }); // Call the image flow
        console.log("[Image Flow] Genkit flow result:", result);
        return result;
    } catch (error: any) {
        console.error('[Image Flow] Error processing estimate form:', error);
        return { items: [], error: error.message || 'Failed to process estimate image due to an unexpected error.' };
    }
}
