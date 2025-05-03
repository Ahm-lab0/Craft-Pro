'use server';
/**
 * @fileOverview Defines a Genkit flow to aggregate report data for a specific user.
 *
 * - aggregateReportsFlow - The main Genkit flow function.
 * - AggregateReportsInputSchema - Input schema (requires userId).
 * - AggregateReportsOutputSchema - Output schema containing aggregated metrics.
 */

import { ai } from '@/ai/ai-instance'; // Assuming central AI instance
import { z } from 'zod';
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server admin SDK
import { getFirestore, QuerySnapshot } from 'firebase-admin/firestore'; // Import Admin Firestore and types

// --- Input and Output Schemas ---
const AggregateReportsInputSchema = z.object({
    userId: z.string().min(1, "User ID is required.").describe("The Firebase UID of the user whose reports to aggregate."),
});
export type AggregateReportsInput = z.infer<typeof AggregateReportsInputSchema>;

const AggregateReportsOutputSchema = z.object({
    totalEstimates: z.number().int().describe("Total number of estimates created by the user."),
    acceptedEstimates: z.number().int().describe("Number of estimates accepted by clients."),
    activeProjects: z.number().int().describe("Number of projects currently in 'execution' or 'control' status."),
    avgProjectDurationDays: z.number().nullable().describe("Average duration of completed projects in days (null if no completed projects)."),
    totalRevenueAccepted: z.number().describe("Total revenue from accepted estimates."),
    // profitabilityTrends: z.any().describe("Placeholder for profitability calculation results."), // Placeholder
    status: z.string().describe("Completion status (e.g., 'success', 'no_data', 'error').")
});
export type AggregateReportsOutput = z.infer<typeof AggregateReportsOutputSchema>;

// --- Helper Functions (Implement actual logic) ---

/**
 * Placeholder: Calculates the average duration of completed projects.
 * @param projectsSnap Firestore query snapshot of projects.
 * @returns Average duration in days or null.
 */
function calculateAvgDuration(projectsSnap: QuerySnapshot): number | null {
    console.log("[Aggregate Flow] Calculating average project duration...");
    let totalDurationDays = 0;
    let completedCount = 0;

    projectsSnap.forEach(doc => {
        const data = doc.data();
        // Assuming 'closed' status means completed and dates are Timestamps
        if (data.status === 'closed' && data.startDate && data.endDate) {
            try {
                const startDate = data.startDate.toDate(); // Convert Timestamps to Dates
                const endDate = data.endDate.toDate();
                if (endDate >= startDate) {
                    const durationMillis = endDate.getTime() - startDate.getTime();
                    totalDurationDays += durationMillis / (1000 * 60 * 60 * 24); // Convert ms to days
                    completedCount++;
                } else {
                    console.warn(`[Aggregate Flow] Project ${doc.id} has end date before start date.`);
                }
            } catch (e) {
                 console.error(`[Aggregate Flow] Error processing dates for project ${doc.id}:`, e);
            }
        }
    });

    if (completedCount === 0) {
        console.log("[Aggregate Flow] No completed projects with valid dates found for duration calculation.");
        return null;
    }

    const avgDuration = totalDurationDays / completedCount;
    console.log(`[Aggregate Flow] Average duration: ${avgDuration.toFixed(2)} days for ${completedCount} projects.`);
    return avgDuration;
}

/**
 * Placeholder: Calculates profitability trends. Replace with actual business logic.
 * @param projectsSnap Firestore query snapshot of projects.
 * @returns Profitability data (structure depends on your logic).
 */
function calculateProfitability(projectsSnap: QuerySnapshot): any {
    console.warn("[Aggregate Flow] Profitability calculation is not implemented.");
    // Example: Calculate profit margin based on estimate total vs actual costs (if tracked)
    return { status: "not_implemented" }; // Placeholder
}

// --- Genkit Flow Definition ---
const aggregateReportsInternalFlow = ai.defineFlow<
    typeof AggregateReportsInputSchema,
    typeof AggregateReportsOutputSchema
>(
    {
        name: 'aggregateReportsFlow', // Consistent naming
        inputSchema: AggregateReportsInputSchema,
        outputSchema: AggregateReportsOutputSchema,
        description: "Aggregates estimate and project data for a user to generate key performance indicators.",
    },
    async ({ userId }) => {
        console.log(`[Aggregate Flow] Starting aggregation for user: ${userId}`);

        try {
            const adminApp = getFirebaseAdminApp();
            const db = getFirestore(adminApp);

            // Fetch estimates
            const estimatesSnap = await db.collection(`users/${userId}/estimates`).get();
            // Fetch projects
            const projectsSnap = await db.collection('projects').where('userId', '==', userId).get(); // Assuming projects are top-level

            if (estimatesSnap.empty && projectsSnap.empty) {
                console.log(`[Aggregate Flow] No estimates or projects found for user ${userId}.`);
                 return {
                    totalEstimates: 0,
                    acceptedEstimates: 0,
                    activeProjects: 0,
                    avgProjectDurationDays: null,
                    totalRevenueAccepted: 0,
                    // profitabilityTrends: null,
                    status: 'no_data'
                 };
            }


            // --- Business logic calculations ---
            const totalEstimates = estimatesSnap.size;
            const acceptedEstimates = estimatesSnap.docs.filter(doc => doc.data()?.status === 'accepted').length;
            const totalRevenueAccepted = estimatesSnap.docs
                .filter(doc => doc.data()?.status === 'accepted')
                .reduce((sum, doc) => sum + (doc.data()?.total || 0), 0);

            const activeProjects = projectsSnap.docs.filter(p => {
                const status = p.data()?.status;
                return status === 'execution' || status === 'control'; // Define 'active' status
            }).length;

            const avgProjectDurationDays = calculateAvgDuration(projectsSnap);
            // const profitabilityTrends = calculateProfitability(projectsSnap); // Placeholder

            console.log(`[Aggregate Flow] Aggregation complete for user ${userId}.`);
            return {
                totalEstimates,
                acceptedEstimates,
                activeProjects,
                avgProjectDurationDays,
                totalRevenueAccepted,
                // profitabilityTrends,
                status: 'success'
            };

        } catch (error: any) {
            console.error(`[Aggregate Flow] Error during aggregation for user ${userId}:`, error);
            // Return error status, ensure all fields exist in the output schema even on error
             return {
                totalEstimates: 0,
                acceptedEstimates: 0,
                activeProjects: 0,
                avgProjectDurationDays: null,
                totalRevenueAccepted: 0,
                // profitabilityTrends: null,
                status: `error: ${error.message || 'Unknown error'}`
            };
        }
    }
);


/**
 * Exported async function wrapper for the aggregateReportsFlow.
 */
export async function runAggregateReports(input: AggregateReportsInput): Promise<AggregateReportsOutput> {
    return aggregateReportsInternalFlow(input);
}

