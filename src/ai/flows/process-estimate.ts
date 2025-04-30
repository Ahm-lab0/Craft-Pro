
'use server';
/**
 * @fileOverview Processes a handwritten estimate image to extract line items.
 *
 * - processEstimate - A function that handles the estimate processing.
 * - ProcessEstimateInput - The input type for the processEstimate function.
 * - ProcessEstimateOutput - The return type for the processEstimate function.
 */

import { ai } from '@/ai/ai-instance';
import { z } from 'genkit';
import { convertImageToDataUri } from '@/lib/utils'; // Assuming a utility function exists

// Define the schema for a single line item
const LineItemSchema = z.object({
    id: z.string().describe('A unique identifier for the line item.'),
    description: z.string().describe('The description of the item or service.'),
    quantity: z.number().optional().describe('The quantity of the item (if specified).'),
    price: z.number().optional().describe('The price of the item (if specified).'),
});
export type LineItem = z.infer<typeof LineItemSchema>;

// Define the input schema - takes FormData directly
const ProcessEstimateInputSchema = z.instanceof(FormData);
export type ProcessEstimateInput = z.infer<typeof ProcessEstimateInputSchema>;

// Define the output schema
const ProcessEstimateOutputSchema = z.object({
    items: z.array(LineItemSchema).describe('The extracted line items from the estimate.'),
    error: z.string().nullable().describe('Any error message encountered during processing.'),
});
export type ProcessEstimateOutput = z.infer<typeof ProcessEstimateOutputSchema>;


// The exported function that will be used by the React Server Action (useFormState)
export async function processEstimate(
    prevState: ProcessEstimateOutput,
    formData: ProcessEstimateInput
): Promise<ProcessEstimateOutput> {
    const imageFile = formData.get('image') as File | null;

    if (!imageFile || imageFile.size === 0) {
        return { items: [], error: 'No image file provided.' };
    }

    try {
        // Convert the image file to a data URI
        const imageDataUri = await convertImageToDataUri(imageFile);

        // Call the Genkit flow
        const result = await processEstimateFlow({ imageDataUri });
        return result; // The flow now returns the correct ProcessEstimateOutput structure
    } catch (error: any) {
        console.error('Error processing estimate:', error);
        return { items: [], error: error.message || 'Failed to process estimate.' };
    }
}


// Define the input schema for the internal Genkit flow (uses data URI)
const FlowInputSchema = z.object({
    imageDataUri: z
        .string()
        .describe(
            "A photo of the handwritten estimate, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
        ),
});


// Define the prompt for extracting line items
const extractItemsPrompt = ai.definePrompt({
    name: 'extractEstimateItemsPrompt',
    input: {
        schema: FlowInputSchema, // Use the data URI input schema
    },
    output: {
        // Define the expected output structure from the LLM
        schema: z.object({
            extractedItems: z.array(z.object({
                description: z.string().describe('The description of the item or service mentioned in the estimate.'),
                quantity: z.number().optional().describe('The quantity, if mentioned.'),
                price: z.number().optional().describe('The price, if mentioned.'),
            })).describe('An array of line items extracted from the estimate image.'),
        }),
    },
    prompt: `Analyze the provided image of a handwritten job estimate. Extract each line item, identifying its description, quantity (if available), and price (if available). Structure the output as an array of objects, each containing 'description', 'quantity', and 'price'. If quantity or price is not clearly identifiable for an item, omit the field or set it to null.

Estimate Image: {{media url=imageDataUri}}`,
});

// Define the Genkit flow
const processEstimateFlow = ai.defineFlow<
    typeof FlowInputSchema, // Input is the data URI object
    typeof ProcessEstimateOutputSchema // Output includes items and potential error
>(
    {
        name: 'processEstimateFlow',
        inputSchema: FlowInputSchema,
        outputSchema: ProcessEstimateOutputSchema,
    },
    async (input) => {
        try {
            const { output } = await extractItemsPrompt(input);

            if (!output) {
                throw new Error('No output received from the AI model.');
            }

            // Transform the LLM output to match ProcessEstimateOutputSchema
            const itemsWithIds: LineItem[] = output.extractedItems.map((item, index) => ({
                ...item,
                id: `item-${Date.now()}-${index}`, // Generate a simple unique ID
            }));

            return {
                items: itemsWithIds,
                error: null,
            };
        } catch (error: any) {
            console.error('Error in processEstimateFlow:', error);
            // Return the error within the defined output schema
            return {
                items: [],
                error: error.message || 'An internal error occurred during processing.',
            };
        }
    }
);
