
import { z } from 'zod';

// Define the schema for a single estimate line item (Export for reuse)
// Make numeric fields optional and nullable to handle cases where LLM might omit them or they are genuinely not applicable
export const EstimateItemSchema = z.object({
  id: z.string().describe("A unique identifier for the line item."),
  type: z.enum(['MATERIAL', 'LABOR', 'COST', 'UNKNOWN']).describe("The type of the line item (Material, Labor, Other Cost, or Unknown)."),
  description: z.string().describe("The description of the item or service."),
  quantity: z.number().optional().nullable().describe("The quantity of the item (if specified)."),
  unitCost: z.number().optional().nullable().describe("The cost per unit of the item (if specified)."), // Renamed from unit_cost to be consistent internally
  total: z.number().optional().nullable().describe("The total cost for this line item (if specified or calculable).")
});
export type EstimateItem = z.infer<typeof EstimateItemSchema>;

// Define the output schema for estimate processing flows (Export for reuse)
export const ProcessEstimateOutputSchema = z.object({
    items: z.array(EstimateItemSchema).describe('The validated line items extracted from the estimate.'),
    error: z.string().nullable().describe('Any error message encountered during processing.'),
});
export type ProcessEstimateOutput = z.infer<typeof ProcessEstimateOutputSchema>;
