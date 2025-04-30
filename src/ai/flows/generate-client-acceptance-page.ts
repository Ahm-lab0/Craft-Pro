'use server';
/**
 * @fileOverview Generates a client-specific acceptance page for a quote using a QR code.
 *
 * - generateClientAcceptancePage - A function that generates the acceptance page.
 * - GenerateClientAcceptancePageInput - The input type for the generateClientAcceptancePage function.
 * - GenerateClientAcceptancePageOutput - The return type for the generateClientAcceptancePage function.
 */

import {ai} from '@/ai/ai-instance';
import {z} from 'genkit';
import {getQuote} from '@/services/quote';

const GenerateClientAcceptancePageInputSchema = z.object({
  quoteId: z.string().describe('The ID of the quote to generate the acceptance page for.'),
});
export type GenerateClientAcceptancePageInput = z.infer<typeof GenerateClientAcceptancePageInputSchema>;

const GenerateClientAcceptancePageOutputSchema = z.object({
  acceptancePageUrl: z.string().describe('The URL of the client acceptance page, encoded as a QR code data URI.'),
});
export type GenerateClientAcceptancePageOutput = z.infer<typeof GenerateClientAcceptancePageOutputSchema>;

export async function generateClientAcceptancePage(input: GenerateClientAcceptancePageInput): Promise<GenerateClientAcceptancePageOutput> {
  return generateClientAcceptancePageFlow(input);
}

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
    return `https://example.com/accept-quote?quoteId=${input.quoteId}`;
  }
);

const generateQrCode = ai.defineTool({
  name: 'generateQrCode',
  description: 'Generates a QR code as a data URI for a given URL.',
  inputSchema: z.object({
    url: z.string().describe('The URL to encode in the QR code.'),
  }),
  outputSchema: z.string().describe('The QR code as a data URI.'),
}, async input => {
  // In a real implementation, this would use a QR code generation library.
  // This is a placeholder that returns a data URI with the URL.
  const qrCodeDataUri = `data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"%3E%3CText x="10" y="20"%3E${input.url}%3C/Text%3E%3C/svg%3E`;
  return qrCodeDataUri;
});

const prompt = ai.definePrompt({
  name: 'generateClientAcceptancePagePrompt',
  tools: [getQuoteAcceptancePageUrl, generateQrCode],
  input: {
    schema: GenerateClientAcceptancePageInputSchema,
  },
  output: {
    schema: GenerateClientAcceptancePageOutputSchema,
  },
  prompt: `First, get the URL for the acceptance page by calling the getQuoteAcceptancePageUrl tool using the quoteId.  Then, generate a QR code for the acceptance page URL, and return the QR code data URI.
`,
});

const generateClientAcceptancePageFlow = ai.defineFlow<
  typeof GenerateClientAcceptancePageInputSchema,
  typeof GenerateClientAcceptancePageOutputSchema
>(
  {
    name: 'generateClientAcceptancePageFlow',
    inputSchema: GenerateClientAcceptancePageInputSchema,
    outputSchema: GenerateClientAcceptancePageOutputSchema,
  },
  async input => {
    const quote = await getQuote(input.quoteId);
    if (!quote) {
      throw new Error(`Quote with id ${input.quoteId} not found`);
    }

    const acceptancePageUrlResult = await getQuoteAcceptancePageUrl({
      quoteId: input.quoteId,
    });
    const qrCodeDataUri = await generateQrCode({
      url: acceptancePageUrlResult,
    });
    return { acceptancePageUrl: qrCodeDataUri };
  }
);
