
import '@/ai/flows/generate-client-acceptance-page.ts';
import '@/ai/flows/process-voice-estimate.ts'; // Voice processing flow
import '@/ai/flows/extract-items-from-text.ts'; // Text extraction flow
import '@/ai/flows/process-estimate-image.ts'; // Image processing flow
import '@/ai/flows/autoFollowUpReminderFlow.ts'; // Import the new reminder flow
import '@/ai/flows/generateMonthlyReportFlow.ts'; // Import the new report flow

// Other flows used by server actions don't need explicit registration here
// if they are directly exported and imported by the action files.

console.log("Genkit Dev Server: Loaded flows - client acceptance, voice, text, image, reminder, report.");

