// src/ai/flows/project-reporting.flow.ts
'use server';
/**
 * @fileOverview Genkit flow to generate reports and analysis for a specific project.
 *
 * - projectReportFlow - The main Genkit flow function.
 * - ProjectReportInputSchema - Input schema (requires projectId).
 * - ProjectReportOutputSchema - Output schema containing summary, risks, recommendations.
 */

import { ai } from '@/ai/ai-instance'; // Use central AI instance
import { defineFlow } from '@genkit-ai/flow'; // Assuming Genkit v1.x defineFlow
import { z } from 'zod';
// Import the centralized service to fetch project data
import { getProject, getProjectTasks, getProjectMilestones } from '@/services/project-service';
// Import analysis helper (assuming it exists and returns ProjectAnalysis type)
import { analyzeProjectData } from '@/ai/utils/analysis-helper';
import type { Project, ProjectAnalysis, ProjectTask, ProjectMilestone } from '@/types/project'; // Import types
import { geminiPro } from '@genkit-ai/googleai'; // Import a specific model reference


// --- Input and Output Schemas ---
const ProjectReportInputSchema = z.object({
  projectId: z.string().min(1, "Project ID is required."),
});
export type ProjectReportInput = z.infer<typeof ProjectReportInputSchema>;

// Define a more specific output schema based on the example
const ProjectReportOutputSchema = z.object({
  summary: z.string().describe("An executive summary of the project's status and performance."),
  risks: z.array(z.string()).describe("A list of identified potential risks."),
  recommendations: z.array(z.string()).describe("A list of actionable recommendations."),
  // Add other analysis results if needed
  analysisDataUsed: z.custom<ProjectAnalysis>().optional().describe("The underlying analysis data used for generation (optional)."),
});
export type ProjectReportOutput = z.infer<typeof ProjectReportOutputSchema>;


// --- Helper function placeholders (Implement actual LLM calls) ---

/**
 * Generates an executive summary based on project analysis data.
 * @param analysis The project analysis data.
 * @returns A promise resolving to the summary string.
 */
async function generateSummary(analysis: ProjectAnalysis): Promise<string> {
   console.log("[Report Flow] Generating Summary based on:", analysis);
   // TODO: Implement actual LLM call using Genkit
   try {
        const { output } = await ai.generate({
            model: geminiPro, // Ensure geminiPro is correctly configured/imported
            prompt: `Generate a concise executive summary (2-3 sentences) highlighting the key status, progress, and any major concerns based on the following project analysis data:\n\n${JSON.stringify(analysis, null, 2)}\n\nSummary:`,
            config: { temperature: 0.5 },
        });
        return output?.text() ?? "Summary generation failed."; // Use .text() for Genkit 1.x
    } catch (error) {
        console.error("[Report Flow] Error generating summary:", error);
        return "Could not generate project summary due to an error.";
    }
}

/**
 * Identifies potential risks based on project analysis data.
 * @param analysis The project analysis data.
 * @returns A promise resolving to an array of risk strings.
 */
async function identifyRisks(analysis: ProjectAnalysis): Promise<string[]> {
    console.log("[Report Flow] Identifying Risks based on:", analysis);
    // TODO: Implement actual LLM call using Genkit
     try {
        const { output } = await ai.generate({
            model: geminiPro,
            prompt: `Based on the following project analysis data, identify potential risks (list format, max 3-5 risks):\n\n${JSON.stringify(analysis, null, 2)}\n\Risks:\n- `, // Prompting for list format
            config: { temperature: 0.6, stopSequences: ["\n\n"] }, // Adjust config as needed
        });
         const risksText = output?.text() ?? "";
         // Split risks by newline and filter empty lines
         return risksText.split('\n- ').map(r => r.trim()).filter(r => r.length > 0);
    } catch (error) {
        console.error("[Report Flow] Error identifying risks:", error);
        return ["Could not identify risks due to an error."];
    }
}

/**
 * Generates actionable recommendations based on project analysis data.
 * @param analysis The project analysis data.
 * @returns A promise resolving to an array of recommendation strings.
 */
async function generateRecommendations(analysis: ProjectAnalysis): Promise<string[]> {
   console.log("[Report Flow] Generating Recommendations based on:", analysis);
   // TODO: Implement actual LLM call using Genkit
    try {
        const { output } = await ai.generate({
            model: geminiPro,
            prompt: `Based on the following project analysis data, provide actionable recommendations (list format, max 3-5 recommendations):\n\n${JSON.stringify(analysis, null, 2)}\n\Recommendations:\n- `,
            config: { temperature: 0.7, stopSequences: ["\n\n"] },
        });
         const recommendationsText = output?.text() ?? "";
         // Split recommendations by newline and filter empty lines
         return recommendationsText.split('\n- ').map(r => r.trim()).filter(r => r.length > 0);
    } catch (error) {
        console.error("[Report Flow] Error generating recommendations:", error);
        return ["Could not generate recommendations due to an error."];
    }
}


// --- Genkit Flow Definition ---
// Keep internal flow private
const projectReportInternalFlow = defineFlow<
  typeof ProjectReportInputSchema,
  typeof ProjectReportOutputSchema
>(
  {
    name: 'projectReportFlow', // Consistent naming
    inputSchema: ProjectReportInputSchema,
    outputSchema: ProjectReportOutputSchema,
    description: "Generates a project report including summary, risks, and recommendations using AI.",
  },
  async ({ projectId }) => {
    console.log(`[Report Flow] Starting report generation for project: ${projectId}`);

    try {
      // 1. Fetch Project Data using the centralized service
      const project: Project | null = await getProject(projectId);
      if (!project) {
        throw new Error(`Project with ID ${projectId} not found.`);
      }
      // Fetch subcollections (tasks and milestones)
       const tasks: ProjectTask[] = await getProjectTasks(projectId);
       const milestones: ProjectMilestone[] = await getProjectMilestones(projectId);

      // 2. Analyze Project Data (using the helper utility)
      // This step combines the fetched data into a structured analysis object
      const analysis: ProjectAnalysis = await analyzeProjectData(project, tasks, milestones);
      console.log(`[Report Flow] Analysis complete for project ${projectId}:`, analysis);

      // 3. Generate Report Components using AI
      const [summary, risks, recommendations] = await Promise.all([
        generateSummary(analysis),
        identifyRisks(analysis),
        generateRecommendations(analysis)
      ]);

      console.log(`[Report Flow] Report components generated for project ${projectId}.`);

      // 4. Return the structured report
      return {
        summary,
        risks,
        recommendations,
        analysisDataUsed: analysis, // Optionally include the raw analysis data
      };

    } catch (error: any) {
      console.error(`[Report Flow] Error during report generation for project ${projectId}:`, error);
      // Rethrow or return a structured error output
      // Example returning error within the defined schema:
       return {
           summary: "Failed to generate report summary.",
           risks: [`Error: ${error.message || 'Unknown error'}`],
           recommendations: ["Could not generate recommendations due to an error."],
       };
       // Or rethrow: throw new Error(`Project report generation failed: ${error.message}`);
    }
  }
);


/**
 * Exported async function wrapper for the projectReportFlow.
 * Use this function to invoke the flow.
 */
export async function runProjectReport(input: ProjectReportInput): Promise<ProjectReportOutput> {
    return projectReportInternalFlow(input);
}

    