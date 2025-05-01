'use server';
/**
 * @fileOverview Defines a Genkit flow to generate a monthly report for a user.
 *
 * - generateMonthlyReportFlow - The main Genkit flow function.
 * - GenerateMonthlyReportInput - Input schema (requires userId).
 * - GenerateMonthlyReportOutput - Output schema detailing report generation status and data.
 */

import { ai } from '@/ai/ai-instance';
import { z } from 'zod';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { format } from 'date-fns'; // Ensure date-fns is installed: pnpm add date-fns

// Define input schema
const GenerateMonthlyReportInputSchema = z.object({
    userId: z.string().min(1, "User ID is required.").describe("The Firebase UID of the user for whom to generate the report."),
    // Optional: Add month/year if generating for a specific past period
    // reportMonth: z.number().int().min(1).max(12).optional(),
    // reportYear: z.number().int().min(2020).optional(),
}).describe("Input required to generate a monthly report.");
export type GenerateMonthlyReportInput = z.infer<typeof GenerateMonthlyReportInputSchema>;

// Define output schema
const TopMaterialSchema = z.object({
    name: z.string().describe("The name (description) of the material."),
    count: z.number().int().positive().describe("How many times this material appeared in estimates."),
});

const GenerateMonthlyReportOutputSchema = z.object({
    status: z.string().describe("Status of the report generation (e.g., 'report_generated', 'no_data', 'failed')."),
    reportId: z.string().nullable().describe("The ID of the generated report document (e.g., YYYY-MM) or null on failure."),
    totalRevenue: z.number().describe("Total revenue from completed/accepted estimates in the period."),
    totalJobs: z.number().int().describe("Total number of estimates processed."),
    topMaterials: z.array(TopMaterialSchema).describe("Top 3 most frequently used materials."),
    error: z.string().nullable().describe("Error message if generation failed.")
}).describe("Result of the monthly report generation flow.");
export type GenerateMonthlyReportOutput = z.infer<typeof GenerateMonthlyReportOutputSchema>;


// Internal flow definition
const generateMonthlyReportInternalFlow = ai.defineFlow<
    typeof GenerateMonthlyReportInputSchema,
    typeof GenerateMonthlyReportOutputSchema
>(
    {
        name: 'generateMonthlyReportFlow', // Name used by runFlow
        inputSchema: GenerateMonthlyReportInputSchema,
        outputSchema: GenerateMonthlyReportOutputSchema,
        description: "Generates a monthly performance report for a specific user based on their estimates.",
    },
    async (input) => {
        console.log(`[Report Flow] Starting report generation for user: ${input.userId}`);

        try {
            const adminApp = getFirebaseAdminApp();
            const db = getFirestore(adminApp);

            // TODO: Implement logic to define the reporting period (e.g., previous month)
            // For now, it processes all estimates for the user
            const reportMonthStr = format(new Date(), 'yyyy-MM'); // Use current month for ID
            const estimatesRef = db.collection(`users/${input.userId}/estimates`);
            const estimatesSnap = await estimatesRef.get();

            if (estimatesSnap.empty) {
                console.log(`[Report Flow] No estimates found for user ${input.userId}.`);
                return {
                    status: 'no_data',
                    reportId: null,
                    totalRevenue: 0,
                    totalJobs: 0,
                    topMaterials: [],
                    error: null,
                };
            }

            let totalRevenue = 0;
            let totalJobs = 0;
            const materialCounter: Record<string, number> = {};

            estimatesSnap.forEach((doc) => {
                const data = doc.data();
                totalJobs++;

                // Calculate revenue only from 'accepted' estimates
                if (data.status === 'accepted') {
                     totalRevenue += data.total || 0;
                }


                // Count materials - iterate through items array if it exists
                 if (Array.isArray(data.items)) {
                     data.items.forEach((item: any) => {
                         // Ensure item is an object and has a description
                         if (typeof item === 'object' && item !== null && typeof item.description === 'string') {
                           // Optional: Filter only items of type 'MATERIAL' if needed
                           // if (item.type === 'MATERIAL') {
                                materialCounter[item.description] = (materialCounter[item.description] || 0) + 1;
                           // }
                         }
                     });
                 }
            });

            const topMaterials = Object.entries(materialCounter)
                .sort(([, countA], [, countB]) => countB - countA) // Sort by count descending
                .slice(0, 3) // Take top 3
                .map(([name, count]): z.infer<typeof TopMaterialSchema> => ({ name, count })); // Map to expected schema

            const reportData = {
                userId: input.userId,
                reportMonth: reportMonthStr,
                totalRevenue,
                totalJobs,
                topMaterials,
                generatedAt: Timestamp.now(), // Use Firestore server timestamp
            };

            // Save the report to Firestore
            const reportRef = db.collection(`users/${input.userId}/reports`).doc(reportMonthStr);
            await reportRef.set(reportData);

            console.log(`[Report Flow] Report generated successfully for user ${input.userId} (Report ID: ${reportMonthStr}).`);
            return {
                status: 'report_generated',
                reportId: reportMonthStr,
                totalRevenue,
                totalJobs,
                topMaterials,
                error: null,
            };

        } catch (error: any) {
            console.error(`[Report Flow] Error generating report for user ${input.userId}:`, error);
            return {
                status: 'failed',
                reportId: null,
                totalRevenue: 0,
                totalJobs: 0,
                topMaterials: [],
                error: error.message || 'An unknown error occurred during report generation.',
            };
        }
    }
);


/**
 * Exported async function wrapper for the generateMonthlyReportFlow.
 */
export async function runGenerateMonthlyReport(input: GenerateMonthlyReportInput): Promise<GenerateMonthlyReportOutput> {
    // Call the internal flow definition
    return generateMonthlyReportInternalFlow(input);
}
