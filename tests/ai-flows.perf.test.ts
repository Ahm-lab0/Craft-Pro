// tests/ai-flows.perf.test.ts
import { runFlow } from 'genkit/testing';
import { projectReportFlow } from '../src/ai/flows/project-report.flow';
import { performance } from 'perf_hooks'; // Import performance from perf_hooks for Node.js

// Configure performance thresholds
const PERF_SLA = Number(process.env.PERF_SLA) || 2000; // 2s default
const PERF_SAMPLE_SIZE = 5;

// Mock external dependencies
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

jest.mock('../src/lib/firebase/server', () => ({ // Mock server-side firebase config
  db: mockFirestore({
    projects: {
      proj1: {
        name: 'Test Project',
        status: 'active',
        budget: 150000,
        risks: ['Material delays'],
        userId: 'test-user-id' // Ensure userId is present if needed by flows
      }
    }
  })
}));

// Warmup function to account for cold starts
const warmupFlow = async () => {
  await runFlow(projectReportFlow, { projectId: 'proj1' }); // Pass projectId in object
};

describe('Performance Benchmarking', () => {
  beforeAll(async () => {
    // Initial warmup to stabilize measurements
    await warmupFlow();
  }, 30000); // Extended warmup timeout

  test(`meets ${PERF_SLA}ms SLA (${PERF_SAMPLE_SIZE} samples)`, async () => {
    const durations: number[] = [];

    for (let i = 0; i < PERF_SAMPLE_SIZE; i++) {
      const start = performance.now();
      await runFlow(projectReportFlow, { projectId: 'proj1' }); // Pass projectId in object
      durations.push(performance.now() - start);
    }

    const avgDuration = durations.reduce((a,b) => a + b, 0) / PERF_SAMPLE_SIZE;
    const maxDuration = Math.max(...durations);

    // Use console.log for test output
    console.log("\nPerformance Results:");
    console.table({
      'SLA Threshold': `${PERF_SLA}ms`,
      'Average Duration': `${avgDuration.toFixed(2)}ms`,
      'Max Duration': `${maxDuration.toFixed(2)}ms`,
      'Sample Size': PERF_SAMPLE_SIZE
    });

    expect(maxDuration).toBeLessThan(PERF_SLA);
  }, PERF_SLA * PERF_SAMPLE_SIZE * 2); // Jest timeout
});
