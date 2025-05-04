// tests/ai-flows.test.ts
import { runFlow } from 'genkit/testing';
import { projectReportFlow } from '@/ai/flows/project-report.flow'; // Corrected import path
import type { ProjectReportOutput } from '@/ai/flows/project-report.flow'; // Import output type if needed for schema check
import { z } from 'zod'; // Import Zod if needed for schema definition

// Placeholder for mockFirestore - replace with your actual mock implementation
const mockFirestore = (data: any = {}) => {
    // Simple mock implementation
    const collections: Record<string, Record<string, any>> = data || {};
    return {
        collection: (collectionName: string) => ({
            doc: (docId: string) => ({
                get: async () => {
                    const docData = collections[collectionName]?.[docId];
                    return {
                        exists: !!docData,
                        data: () => docData,
                        get: (field: string) => docData?.[field],
                        ref: { // Mock ref structure if needed by other parts
                             parent: {
                                parent: { id: docData?.userId || 'test-user' } // Example path structure
                             }
                        }
                    };
                },
                 where: (/* field, op, value */) => ({ // Mock where chaining
                    limit: (/* num */) => ({
                        get: async () => ({
                            empty: true,
                            docs: [],
                            size: 0
                        })
                    }),
                    get: async () => ({ // Mock get after where
                         empty: true,
                         docs: [],
                         size: 0
                     })
                 }),
                 limit: (/* num */) => ({ // Mock limit after collection
                     get: async () => ({
                         empty: true,
                         docs: [],
                         size: 0
                     })
                 }),
                 get: async () => ({ // Mock get directly on collection if needed
                     empty: true,
                     docs: [],
                     size: 0
                 })
            }),
            collectionGroup: (/* collectionId */) => ({ // Mock collectionGroup
                where: (/* field, op, value */) => ({
                    where: (/* field, op, value */) => ({ // Mock double where
                         get: async () => ({
                              empty: true,
                              docs: [],
                              size: 0
                          })
                    }),
                    limit: (/* num */) => ({
                         get: async () => ({
                             empty: true,
                             docs: [],
                             size: 0
                         })
                    }),
                    get: async () => ({ // Mock get after where
                         empty: true,
                         docs: [],
                         size: 0
                     })
                })
            })
        })
    };
};

// Define Zod schema for ProjectReportOutput if not imported
const ProjectReportSchema = z.object({
  summary: z.string(),
  risks: z.array(z.string()),
  recommendations: z.array(z.string()),
});


jest.mock('@/lib/firebase/server', () => ({ // Correct path to server config
  getFirebaseAdminApp: jest.fn(() => ({ // Mock the helper function
    firestore: () => mockFirestore({ // Return the mock Firestore instance
        projects: {
            proj1: {
                name: 'Test Project',
                status: 'active',
                budget: 150000,
                risks: ['Material delays'],
                userId: 'test-user-id' // Added userId if needed by flow
            }
        }
    })
  }))
}));


test('generates report with valid structure', async () => {
  // Pass input as an object matching the schema
  const report = await runFlow(projectReportFlow, { projectId: 'proj1' });
  // Validate against the schema defined or imported
  const validationResult = ProjectReportSchema.safeParse(report);
  expect(validationResult.success).toBe(true);
});

test('handles missing project data', async () => {
  // Reset mocks for this specific test case
  jest.resetModules();
  jest.mock('@/lib/firebase/server', () => ({
      getFirebaseAdminApp: jest.fn(() => ({
          firestore: () => mockFirestore() // Empty mock for this test
      }))
  }));
  // Dynamically re-import the flow to use the new mock
  const { projectReportFlow: flowForMissingData } = await import('@/ai/flows/project-report.flow');

  await expect(runFlow(flowForMissingData, { projectId: 'invalid-proj' }))
    .rejects
    .toThrow('Project with ID invalid-proj not found.'); // Match the error thrown in the flow
});

test('validates AI output structure', async () => {
  // Mock the AI generate function
  const mockGenerate = jest.fn().mockResolvedValue({
      output: { // Assuming ai.generate resolves with an object containing output
        summary: "Test summary",
        risks: [],
        recommendations: ["Recommendation 1"]
      }
  });
  // Dynamically mock the ai instance used within the flow
  jest.mock('@/ai/ai-instance', () => ({
      ai: {
          generate: mockGenerate, // Mock the generate function
           // Mock definePrompt to return a function that calls our mockGenerate
           definePrompt: jest.fn(() => async (input: any) => mockGenerate(input))
      }
  }));

  // Dynamically re-import the flow to use the AI mock
  const { projectReportFlow: flowForAIMock } = await import('@/ai/flows/project-report.flow');

  const report = await runFlow(flowForAIMock, { projectId: 'proj1' });

  // Check if the mocked AI function was called (or the prompt function wrapping it)
  // Depending on how ai.generate is called inside the flow (directly or via prompt)
  expect(mockGenerate).toHaveBeenCalled();
  // Validate the structure of the returned report
  expect(report.recommendations).toBeInstanceOf(Array);
  expect(report.summary).toBe("Test summary");
});
