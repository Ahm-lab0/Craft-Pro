
// types/genkit.d.ts
declare module 'genkit' {
  // Import ZodType from zod if it's not globally available in declaration files
  import type { z, ZodType } from 'zod';

  // Define the structure for Flow configuration, including required 'name'
  interface FlowConfig<TInput, TOutput> {
    name: string; // Name is required for defining a flow
    inputSchema?: ZodType<TInput>;
    outputSchema?: ZodType<TOutput>;
    // Add other common optional properties if needed later
    // description?: string;
    // stream?: boolean;
  }

  // Define the signature for the defineFlow function
  export function defineFlow<TInput, TOutput>(
    config: FlowConfig<TInput, TOutput>,
    handler: (input: TInput) => Promise<TOutput>
  ): (input: TInput) => Promise<TOutput>;

  // --- Add Placeholders for other commonly used Genkit functions ---
  // Replace 'any' with more specific types if their exact signatures are known/needed

  // Configuration for the main genkit() initializer
  interface GenkitConfig {
    plugins?: any[]; // Array of plugins
    flowStateStore?: string;
    traceStore?: string;
    registry?: string;
    logLevel?: 'debug' | 'info' | 'warn' | 'error';
    promptDir?: string; // Directory for prompt files
    model?: string; // Default model reference
  }
  // The genkit() initializer function itself
  export function genkit(config: GenkitConfig): any; // Returns the AI instance

  // Configuration for defining prompts
  interface PromptConfig<TInputSchema extends ZodType<any>, TOutputSchema extends ZodType<any>> {
    name: string;
    input?: { schema: TInputSchema };
    output?: { schema: TOutputSchema };
    prompt?: string; // The prompt template text
    model?: any; // Reference to a specific model
    tools?: any[]; // Array of tools available to the prompt
    config?: any; // Additional model-specific config
  }
  // The definePrompt() function
  export function definePrompt<TInputSchema extends ZodType<any>, TOutputSchema extends ZodType<any>>(
     config: PromptConfig<TInputSchema, TOutputSchema>,
     // Allow prompt text to be passed as a second argument sometimes
     promptText?: string
  ): (input: z.infer<TInputSchema>) => Promise<{ output: z.infer<TOutputSchema> | undefined }>;

  // Configuration for defining tools
  interface ToolConfig<TInputSchema extends ZodType<any>, TOutputSchema extends ZodType<any>> {
    name: string;
    description?: string;
    inputSchema?: TInputSchema;
    outputSchema?: TOutputSchema;
  }
  // The defineTool() function
  export function defineTool<TInputSchema extends ZodType<any>, TOutputSchema extends ZodType<any>>(
    config: ToolConfig<TInputSchema, TOutputSchema>,
    handler: (input: z.infer<TInputSchema>) => Promise<z.infer<TOutputSchema>>
  ): any; // Returns the defined tool

  // Placeholder for GenerateRequest if needed elsewhere
  // export interface GenerateRequest { ... }
}
