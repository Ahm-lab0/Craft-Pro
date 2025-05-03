// src/ai/utils/analysis-helper.ts
'use server';
/**
 * @fileOverview Helper utility to analyze project data for reporting.
 */

import type { Project, ProjectAnalysis, ProjectTask, ProjectMilestone } from '@/types/project'; // Import types

/**
 * Analyzes project, task, and milestone data to produce key metrics.
 * This is a placeholder and should be expanded with more sophisticated analysis.
 *
 * @param project The main project data.
 * @param tasks An array of tasks associated with the project.
 * @param milestones An array of milestones associated with the project.
 * @returns An object containing analysis results (ProjectAnalysis).
 */
export async function analyzeProjectData(
    project: Project,
    tasks: ProjectTask[],
    milestones: ProjectMilestone[]
): Promise<ProjectAnalysis> {
    console.log(`[Analysis Helper] Analyzing project ${project.id}...`);

    // --- Basic Analysis ---
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.progress === 100).length;
    const taskCompletionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    const totalMilestones = milestones.length;
    const completedMilestones = milestones.filter(m => m.completed === true).length;
    const milestoneCompletionRate = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0;

    // --- Placeholder for more complex analysis ---
    const avgTaskDuration = calculateAverageTaskDuration(tasks); // Placeholder
    const budgetVariance = calculateBudgetVariance(project); // Placeholder

    console.log(`[Analysis Helper] Analysis complete for project ${project.id}`);

    return {
        projectId: project.id || 'unknown', // Ensure projectId is included
        totalTasks: totalTasks,
        completedTasks: completedTasks,
        taskCompletionRate: parseFloat(taskCompletionRate.toFixed(1)), // Format percentage
        totalMilestones: totalMilestones,
        completedMilestones: completedMilestones,
        milestoneCompletionRate: parseFloat(milestoneCompletionRate.toFixed(1)),
        averageTaskDuration: avgTaskDuration, // Result from placeholder function
        budgetVariance: budgetVariance,       // Result from placeholder function
        // Add more metrics as needed
    };
}

// --- Placeholder Helper Functions ---

function calculateAverageTaskDuration(tasks: ProjectTask[]): number | undefined {
    console.log("[Analysis Helper] Calculating average task duration (placeholder)...");
    let totalDuration = 0;
    let validTaskCount = 0;

    tasks.forEach(task => {
        // Ensure start and end are valid Date objects
        const start = task.start instanceof Date ? task.start : undefined;
        const end = task.end instanceof Date ? task.end : undefined;

        if (start && end && end >= start) {
            const durationMillis = end.getTime() - start.getTime();
            totalDuration += durationMillis / (1000 * 60 * 60 * 24); // Convert to days
            validTaskCount++;
        }
    });

    if (validTaskCount === 0) {
        return undefined; // Or return 0 if preferred
    }

    return parseFloat((totalDuration / validTaskCount).toFixed(1));
}

function calculateBudgetVariance(project: Project): number | undefined {
     console.warn("[Analysis Helper] Budget variance calculation is not implemented.");
    // Example: Compare project.estimatedTotal vs project.actualCost if available
    // const estimated = project.total; // Assuming 'total' is estimated cost
    // const actual = project.actualCost; // Assuming 'actualCost' field exists
    // if (typeof estimated === 'number' && typeof actual === 'number') {
    //     return ((actual - estimated) / estimated) * 100; // Percentage variance
    // }
    return undefined;
}

    