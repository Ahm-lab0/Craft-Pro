// src/app/services/ai.service.ts
import { Injectable } from '@angular/core';
// Correct import for AngularFire Functions
import { Functions, httpsCallable, connectFunctionsEmulator } from '@angular/fire/functions';
import { Observable, from, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '@/environments/environment'; // Assuming environment file exists

// Define response interfaces matching your Genkit schemas
interface ProjectReport {
  summary: string;
  risks: string[];
  recommendations: string[];
}

interface MaterialEstimate {
  material: string;
  estimatedCost: number;
}

// Define the structure expected from the estimateMaterialCosts function response
interface MaterialEstimateResponse {
  // Assuming the Cloud Function returns an object with a 'data' or similar key
  // containing the MaterialEstimate. Adjust based on the actual function response.
  // Example: If the function directly returns the MaterialEstimate object, use MaterialEstimate directly.
  // If it returns { data: MaterialEstimate }, use this structure.
  // For this example, let's assume it returns the object directly for simplicity.
  // data: MaterialEstimate; // Use this if the function nests the result
}

@Injectable({ providedIn: 'root' })
export class AIService {
  // Inject AngularFire Functions service
  constructor(private functions: Functions) {
    // Set region if needed (can also be done in app.module or firebase config)
    // functions.region = 'europe-west1';

    if (!environment.production) {
       // Connect to emulator if not in production
      connectFunctionsEmulator(functions, 'localhost', 5001);
      console.log('Connecting to Firebase Functions emulator on localhost:5001');
    }
  }

  // Simplified handleCallable, expecting the callable function itself
  private handleCallable<RequestData, ResponseData>(
    functionName: string,
    data: RequestData
  ): Observable<ResponseData> {
     const callable = httpsCallable<RequestData, ResponseData>(this.functions, functionName);
     return from(callable(data)).pipe(
        map(result => result.data), // Extract the data from the result
        catchError((error) => {
            console.error(`AI Service Error (${functionName}):`, error);
            // Propagate a standard Error object
            return throwError(() => this.parseFirebaseError(error));
        })
     );
  }


  generateProjectReport(projectId: string): Observable<ProjectReport> {
    // The type arguments for httpsCallable are <RequestData, ResponseData>
    // Assuming the function expects { projectId: string } and returns ProjectReport
     return this.handleCallable< { projectId: string }, ProjectReport>('generateProjectReport', { projectId });
  }


  // Correctly handle the expected response structure for estimateMaterialCosts
  // Assuming estimateMaterialCosts returns { data: MaterialEstimate } based on previous examples
  // If it returns MaterialEstimate directly, change ResponseData type below.
  streamMaterialEstimates(projectId: string): Observable<MaterialEstimateResponse> {
       // IMPORTANT: Adjust the ResponseData type based on the *actual* structure returned by
       // your 'estimateMaterialCosts' Cloud Function.
       // If it returns { data: MaterialEstimate }, use MaterialEstimateResponse.
       // If it returns MaterialEstimate directly, use MaterialEstimate.
       return this.handleCallable<{ projectId: string }, MaterialEstimateResponse>(
         'estimateMaterialCosts',
         { projectId }
       );
  }


  // Helper to parse Firebase errors
  private parseFirebaseError(error: any): Error {
    let message = 'An unexpected error occurred in the AI service.'; // Default message
    const codeMap: { [key: string]: string } = {
      'permission-denied': 'You do not have permission to perform this operation.',
      'invalid-argument': 'Invalid data sent to the service.',
      'unauthenticated': 'Authentication is required for this operation.',
      'not-found': 'The requested operation or resource was not found.',
      'internal': 'An internal server error occurred.',
      // Add more specific Firebase Functions error codes as needed
    };

    if (error.code && codeMap[error.code]) {
      message = codeMap[error.code];
    } else if (error.message) {
      message = `AI Service Error: ${error.message}`; // Use original message if code not mapped
    }

    // Create a standard Error object
    const standardError = new Error(message);
    // Optionally attach the original code if needed for further handling
    (standardError as any).code = error.code;
    return standardError;
  }
}
