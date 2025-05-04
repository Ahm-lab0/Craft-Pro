
import '@/ai/flows/generate-client-acceptance-page.ts';
import '@/ai/flows/process-voice-estimate.ts'; // Voice processing flow
import '@/ai/flows/extract-items-from-text.ts'; // Text extraction flow
import '@/ai/flows/process-estimate-image.ts'; // Image processing flow
import '@/ai/flows/autoFollowUpReminderFlow.ts'; // Import the reminder flow
import '@/ai/flows/generateMonthlyReportFlow.ts'; // Import the report flow
import '@/ai/flows/assignRole.ts'; // Import the new assignRole flow
import '@/lib/genkit/flows/material-sync.ts'; // Import the new material sync flow (syncMaterialsFlow)
import '@/lib/genkit/flows/aggregateReports.ts'; // Import the new aggregate reports flow
import '@/ai/flows/client-classification.flow.ts'; // Import the new client classification flow
import '@/ai/flows/reminder-system.flow.ts'; // Import the new deadline reminder flow

// Import schedulers so they are registered with the dev server/deployment
// import '@/ai/schedulers/reminderScheduler.ts'; // Removed - no longer defines scheduler
// import '@/ai/schedulers/monthlyReportScheduler.ts'; // Removed - no longer defines scheduler


// Other flows used by server actions don't need explicit registration here
// if they are directly exported and imported by the action files.

console.log("Genkit Dev Server: Loaded flows (client acceptance, voice, text, image, reminder, report, assign role, material sync, aggregate reports, client classification, deadline reminders). Scheduling must be handled externally.");
