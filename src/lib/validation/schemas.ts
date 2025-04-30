import { z } from 'zod';

export const ClientSchema = z.object({
  name: z.string().min(2, { message: "Client name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }),
  // Simple 10-digit phone regex, adjust as needed for international formats
  phone: z.string().regex(/^\d{10}$/, { message: "Phone number must be 10 digits." })
});

export const EstimateItemSchema = z.object({
    // Renamed from the original request's EstimateSchema.items content
    id: z.string().optional(), // Optional ID if items need identification
    type: z.enum(['MATERIAL', 'LABOR', 'COST'], { required_error: "Item type is required." }),
    description: z.string().min(5, { message: "Description must be at least 5 characters." }),
    quantity: z.number({ invalid_type_error: "Quantity must be a number." }).positive({ message: "Quantity must be positive." }),
    unitCost: z.number({ invalid_type_error: "Unit cost must be a number." }).nonnegative({ message: "Unit cost cannot be negative." }),
    // total is usually calculated, but can be validated if provided
    // total: z.number().nonnegative().optional()
});


export const EstimateSchema = z.object({
  // Assuming an estimate has an array of items and client details
  items: z.array(EstimateItemSchema)
            .min(1, { message: "Estimate must have at least one item." }), // Ensure at least one item
  client: ClientSchema,
  // Add other estimate-level fields if needed
  // e.g., estimateDate: z.date(), status: z.enum(['draft', 'sent'])
});
