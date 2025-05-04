// src/ai/flows/project-report.flow.ts
'use server';
/**
 * @fileOverview Genkit flow to generate reports and analysis for a specific project.
 *
 * - projectReportFlow - The main Genkit flow function.
 * - ProjectReportInputSchema - Input schema (requires projectId).
 * - ProjectReportOutputSchema - Output schema containing summary, risks, recommendations.
 */

import { defineFlow } from '@genkit-ai/flow'; // Use defineFlow from 'genkit' or '@genkit-ai/flow' based on your genkit version
import { z } from 'zod';
import { ai } from '@/ai/ai-instance'; // Use central AI instance
import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use server-side db access
import { getFirestore } from 'firebase-admin/firestore';
import { Project } from '@/types/project'; // Import Project type
import { geminiPro } from '@genkit-ai/googleai'; // Import specific model

// Define the schema for the expected report output
const ProjectReportSchema = z.object({
  summary: z.string().describe("A concise executive summary of the project's status and performance."),
  risks: z.array(z.string()).describe("A list of identified potential risks."),
  recommendations: z.array(z.string()).describe("A list of actionable recommendations."),
});
export type ProjectReportOutput = z.infer<typeof ProjectReportSchema>; // Export the output type

// Define the input schema explicitly
const ProjectReportInputSchema = z.object({
  projectId: z.string().min(1, "Project ID cannot be empty."),
});
export type ProjectReportInput = z.infer<typeof ProjectReportInputSchema>;


// Define the prompt using ai.definePrompt for structured output
const projectReportPrompt = ai.definePrompt({
  name: 'projectReportPrompt',
  model: geminiPro, // Specify the model
  input: { schema: z.custom<Project>() }, // Input is the Project data object
  output: { schema: ProjectReportSchema }, // Define the expected output structure
  prompt: `Analyze the following construction project data and generate a structured report.

Project Data:
Name: {{{name}}}
Client ID: {{{clientId}}}
Status: {{{status}}}
User ID: {{{userId}}}
Created At: {{{createdAt}}}
Updated At: {{{updatedAt}}}
Start Date: {{{startDate}}}
End Date: {{{endDate}}}
Phases: {{#each phases}} - {{name}} ({{progress}}%){{/each}}
AI Metadata: {{{json aiMetadata}}}

Based on the data, provide:
1.  A brief summary of the project's current status and key details.
2.  A list of potential risks (e.g., schedule delays, budget overruns, resource conflicts). If none are apparent, state "No significant risks identified".
3.  A list of actionable recommendations (e.g., "Allocate additional resources to phase X", "Review budget for Y", "Update client on progress").

Output ONLY a valid JSON object matching the specified schema with keys "summary", "risks", and "recommendations".
`,
});


// Define the flow using the prompt
export const projectReportFlow = defineFlow({
  name: 'projectReport', // Name used for invoking the flow
  inputSchema: ProjectReportInputSchema, // Use the explicit input schema
  outputSchema: ProjectReportSchema, // Use the defined output schema
}, async ({ projectId }) => { // Destructure projectId from input
  try {
    const adminApp = getFirebaseAdminApp();
    const db = getFirestore(adminApp);
    const projectDoc = await db.collection('projects').doc(projectId).get();

    if (!projectDoc.exists) {
      throw new Error(`Project with ID ${projectId} not found.`);
    }
    const project = projectDoc.data() as Project; // Cast to Project type

    // Validate required fields if needed before passing to prompt
    if (!project) {
        throw new Error("Failed to retrieve valid project data.");
    }

    // Call the prompt with the project data
    const { output } = await projectReportPrompt(project);

    if (!output) {
       throw new Error('AI model failed to generate a valid report structure.');
    }

    // The output should already be validated against ProjectReportSchema by definePrompt
    return output;

  } catch (error: any) {
    console.error(`Error in projectReportFlow for project ${projectId}:`, error);
    // Return a structured error or re-throw
    // Example: Return default error structure matching the schema
    return {
        summary: `Failed to generate report: ${error.message}`,
        risks: ["Error retrieving or analyzing project data."],
        recommendations: ["Please check project details and try again."],
    };
    // Or re-throw: throw error;
  }
});

// Exported wrapper function (optional, but good practice)
export async function runProjectReportFlow(input: ProjectReportInput): Promise<ProjectReportOutput> {
  return projectReportFlow(input);
}

// --- REMOVED HELPER FUNCTIONS generateSummary, identifyRisks, generateRecommendations ---
// The logic is now integrated into the single prompt for structured output.
// async function generateSummary(analysis: ProjectAnalysis) { ... }
// async function identifyRisks(analysis: ProjectAnalysis) { ... }
// async function generateRecommendations(analysis: ProjectAnalysis) { ... }
// --- END REMOVED HELPER FUNCTIONS ---
