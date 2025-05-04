// src/app/services/ai.service.ts
import { Injectable } from '@angular/core';
// Updated AngularFire Functions import path if needed (adjust based on your Angular version)
import { Functions, httpsCallable, connectFunctionsEmulator, HttpsCallableResult } from '@angular/fire/functions';
import { Observable, from, throwError } from 'rxjs';
import { catchError, map, retry } from 'rxjs/operators'; // Import retry operator
import { environment } from '@/environments/environment'; // Import environment config

// Import shared types
import type { ProjectReport, MaterialEstimate, AIError, AIErrorCode } from '@/types/ai';

// Define the structure expected from the estimateMaterialCosts function response
// Adjust based on the actual Cloud Function response structure
interface MaterialEstimateResponse {
  // If the function returns { data: MaterialEstimate }
   data: MaterialEstimate;
  // If the function returns MaterialEstimate directly, comment out 'data:'
  // material: string;
  // estimatedCost: number;
  // unit: string;
}

@Injectable({ providedIn: 'root' })
export class AIService {
  // Set region when initializing functions instance
  private functions: Functions;

  constructor(functionsInstance: Functions) { // Inject Functions instance
    this.functions = functionsInstance; // Assign injected instance
    // Set region explicitly (recommended for clarity)
    this.functions.region = 'europe-west1';

    if (!environment.production && environment.firebase?.emulators?.functions) {
       console.log(`Connecting to Functions emulator: ${environment.firebase.emulators.functions.host}:${environment.firebase.emulators.functions.port}`);
      // Connect to emulator using environment config
      connectFunctionsEmulator(
        this.functions,
        environment.firebase.emulators.functions.host,
        environment.firebase.emulators.functions.port
      );
    }
  }

  // Centralized handler for callable functions with error parsing and retry
  private handleCallable<RequestData, ResponseData>(
    functionName: string,
    data: RequestData
  ): Observable<ResponseData> {
     const callable = httpsCallable<RequestData, ResponseData>(this.functions, functionName);
     return from(callable(data)).pipe(
        map(result => result.data), // Extract the data from the result
        retry(2), // EU compliance: Retry up to 2 times on failure
        catchError((error) => {
            console.error(`AI Service Error (${functionName}):`, error);
            // Propagate a structured AIError object
            return throwError(() => this.parseFirebaseError(error));
        })
     );
  }


  // Generate Project Report method
  generateProjectReport(projectId: string): Observable<ProjectReport> {
    // Define the expected input type for the cloud function call
    interface ReportRequestData {
        projectId: string;
        _region?: string; // Optional GDPR flag as requested
    }
    const requestData: ReportRequestData = { projectId };
    // Add GDPR flag if needed by your backend logic
    // requestData._region = 'EU';

    // Specify input and output types for type safety
    return this.handleCallable<ReportRequestData, ProjectReport>('generateProjectReport', requestData);
  }


  // Stream Material Estimates method
  // Note: httpsCallable doesn't inherently support streaming back in the traditional sense.
  // The Cloud Function 'estimateMaterialCosts' likely returns the full result, not a stream.
  // If true streaming is needed, WebSockets or Server-Sent Events via a different Function type are required.
  // This implementation assumes the Cloud Function returns a response containing the material data.
  streamMaterialEstimates(projectId: string): Observable<MaterialEstimate> {
       // Define expected input type
       interface EstimateRequestData { projectId: string };
       // Define expected response type from the Cloud Function *before* data extraction
       // Adjust this based on the actual { data: ... } structure if necessary
       interface EstimateResponseWrapper { data: MaterialEstimate };

       // Specify input and the *wrapper* response type for the callable
       return this.handleCallable<EstimateRequestData, EstimateResponseWrapper>(
         'estimateMaterialCosts',
         { projectId }
       ).pipe(
          map(response => response.data) // Extract the nested 'data' field
       );
  }


  // Updated error parser using the AIError type and EU-specific messaging
  private parseFirebaseError(error: any): AIError {
    const code = error.code || 'unknown';
    let specificMessage = 'An unexpected error occurred.';
    let errorCodeMapped: AIErrorCode = 'unknown';

    // Map Firebase error codes to AIErrorCodes and specific messages
    switch (code) {
        case 'permission-denied':
        case 'unauthenticated': // Group unauthenticated with permission denied
            errorCodeMapped = 'permission-denied'; // Use the specific AIErrorCode
            specificMessage = 'Action prohibited under EU GDPR regulations or authentication failed.';
            break;
        case 'invalid-argument':
            errorCodeMapped = 'invalid-argument';
            specificMessage = 'Invalid request format (EC Directive 2002/58/EC).';
            break;
        case 'internal':
             errorCodeMapped = 'internal';
             specificMessage = 'An internal server error occurred.';
             break;
         case 'not-found':
              errorCodeMapped = 'unknown'; // Map not-found to unknown or a more specific code if needed
              specificMessage = 'The requested operation or resource was not found.';
              break;
        // Add more Firebase error codes as needed
        default:
            errorCodeMapped = 'unknown';
            specificMessage = `Undefined error per EU technical standards (${code})`;
            break;
    }

    // Return the structured AIError object
    return {
      code: errorCodeMapped,
      message: specificMessage,
    };
  }
}
