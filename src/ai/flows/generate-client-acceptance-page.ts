'use server';
/**
 * @fileOverview Generates a client-specific acceptance page for a quote using a QR code.
 *
 * - generateClientAcceptancePageFlow - The main Genkit flow function that generates the acceptance page QR code.
 */

import {ai} from '@/ai/ai-instance';
import {z} from 'genkit';
import {getQuote} from '@/services/quote';

// Define input schema internally
const GenerateClientAcceptancePageInputSchema = z.object({
  quoteId: z.string().describe('The ID of the quote to generate the acceptance page for.'),
});
// Type not exported
type GenerateClientAcceptancePageInput = z.infer<typeof GenerateClientAcceptancePageInputSchema>;

// Define output schema internally
const GenerateClientAcceptancePageOutputSchema = z.object({
  acceptancePageUrl: z.string().describe('The URL of the client acceptance page, encoded as a QR code data URI.'),
});
// Type not exported
type GenerateClientAcceptancePageOutput = z.infer<typeof GenerateClientAcceptancePageOutputSchema>;


// Tool to get the URL (internal)
const getQuoteAcceptancePageUrl = ai.defineTool(
  {
    name: 'getQuoteAcceptancePageUrl',
    description: 'Returns the URL of the acceptance page for a given quote ID.',
    inputSchema: z.object({
      quoteId: z.string().describe('The ID of the quote.'),
    }),
    outputSchema: z.string().describe('The URL of the acceptance page.'),
  },
  async input => {
    // TODO: Implement the logic to generate a unique URL for the quote acceptance page.
    // This should include the quoteId in the URL so that the acceptance page can
    // retrieve the quote details from Firestore.
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002'; // Fallback for local dev
    return `${appUrl}/accept-quote?quoteId=${input.quoteId}`;
  }
);

// Tool to generate QR code (internal)
const generateQrCode = ai.defineTool({
  name: 'generateQrCode',
  description: 'Generates a QR code as a data URI for a given URL.',
  inputSchema: z.object({
    url: z.string().describe('The URL to encode in the QR code.'),
  }),
  outputSchema: z.string().describe('The QR code as a data URI.'),
}, async input => {
  // In a real implementation, this would use a QR code generation library (e.g., qrcode).
  // This is a placeholder that returns a simple SVG representation.
  // Consider adding `qrcode` package: `pnpm add qrcode @types/qrcode`
  // Example with qrcode:
  // import QRCode from 'qrcode';
  // try {
  //   const qrCodeDataUri = await QRCode.toDataURL(input.url, { errorCorrectionLevel: 'H' });
  //   return qrCodeDataUri;
  // } catch (err) {
  //   console.error('QR code generation failed:', err);
  //   throw new Error('Failed to generate QR code.');
  // }

  // Placeholder SVG:
  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="white"/><text x="10" y="20" font-family="Arial" font-size="10">QR:</text><text x="10" y="40" font-family="Arial" font-size="10" textLength="180" lengthAdjust="spacingAndGlyphs">${input.url.substring(0,100)}...</text></svg>`;
  const qrCodeDataUri = `data:image/svg+xml;base64,${Buffer.from(svgContent).toString('base64')}`;
  console.warn("Using placeholder QR code SVG. Install 'qrcode' for actual QR codes.");
  return qrCodeDataUri;
});

// Define the prompt internally
const prompt = ai.definePrompt({
  name: 'generateClientAcceptancePagePrompt',
  tools: [getQuoteAcceptancePageUrl, generateQrCode],
  input: {
    schema: GenerateClientAcceptancePageInputSchema,
  },
  output: {
    schema: GenerateClientAcceptancePageOutputSchema,
  },
  prompt: `First, get the URL for the acceptance page by calling the getQuoteAcceptancePageUrl tool using the quoteId. Then, generate a QR code for that URL using the generateQrCode tool. Finally, return the QR code data URI in the acceptancePageUrl field.

Quote ID: {{{quoteId}}}`,
});

// Define the flow
// This is the ONLY export from this file.
export const generateClientAcceptancePageFlow = ai.defineFlow<
  typeof GenerateClientAcceptancePageInputSchema,
  typeof GenerateClientAcceptancePageOutputSchema
>(
  {
    name: 'generateClientAcceptancePageFlow', // Name used by runFlow
    inputSchema: GenerateClientAcceptancePageInputSchema,
    outputSchema: GenerateClientAcceptancePageOutputSchema,
  },
  async (input: GenerateClientAcceptancePageInput): Promise<GenerateClientAcceptancePageOutput> => {
    console.log(`[QR Flow] Generating QR for quote ID: ${input.quoteId}`);
    const quote = await getQuote(input.quoteId); // Fetches quote (checks auth internally)
    if (!quote) {
      console.error(`[QR Flow] Quote with id ${input.quoteId} not found or user unauthorized.`);
      throw new Error(`Quote with id ${input.quoteId} not found or access denied.`);
    }

    // Call the prompt which orchestrates the tool calls
    const { output } = await prompt(input);

    if (!output || !output.acceptancePageUrl) {
        console.error('[QR Flow] Flow failed to generate QR code URL.');
        throw new Error('Failed to generate the acceptance page QR code.');
    }

    console.log(`[QR Flow] Successfully generated QR code data URI for quote ${input.quoteId}.`);
    return output; // The prompt's output already matches GenerateClientAcceptancePageOutputSchema
  }
);
