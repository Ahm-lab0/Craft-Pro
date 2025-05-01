
import '@/ai/flows/generate-client-acceptance-page.ts';
import '@/ai/flows/process-voice-estimate.ts'; // Import the new voice flow
import '@/ai/flows/extract-items-from-text.ts'; // Import the new text extraction flow
// The new flow is in src/lib/ai/flow.ts and doesn't need explicit registration here for the dev server
// if it's directly exported and used by server actions.
// import '@/ai/flows/process-estimate.ts'; // Keep image processing flow if still used


