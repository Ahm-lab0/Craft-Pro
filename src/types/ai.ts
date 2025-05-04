// src/types/ai.ts

// Define response interfaces matching Genkit schemas/Cloud Function outputs
export interface ProjectReport {
  summary: string;
  risks: string[];
  recommendations: string[];
}

export interface MaterialEstimate {
  material: string;
  estimatedCost: number;
  unit: string; // Added unit based on user request
}

// Define a type for structured errors
export type AIErrorCode = 'permission-denied' | 'invalid-argument' | 'unauthenticated' | 'internal' | 'unknown';

export interface AIError {
  code: AIErrorCode;
  message: string;
}
