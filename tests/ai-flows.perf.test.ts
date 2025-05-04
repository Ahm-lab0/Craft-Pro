import { trackMetric } from "../src/lib/monitoring";
// tests/ai-flows.perf.test.ts
import { runFlow } from '@genkit-ai/flow';
import { projectReportFlow } from '../src/ai/flows/project-report.flow'; // Adjust path as needed
import { performance } from 'perf_hooks'; // Import performance from perf_hooks for Node.js
import { trackAIMetrics } from '../src/lib/monitoring'; // Import the monitoring utility

// Configure performance thresholds from environment variables
const PERF_SLA = Number(process.env.PERF_SLA) || 2000; // 2s default SLA
const PERF_SAMPLE_SIZE = Number(process.env.SAMPLE_SIZE) || 5; // Default sample size

// Mock external dependencies (e.g., Firestore)
// Placeholder mock - replace with your actual mock implementation if needed by the flow
const mockFirestore = (data: any = {}) => {
    const collections: Record<string, Record<string, any>> = data || {};
    return {
        collection: (collectionName: string) => ({
            doc: (docId: string) => ({
                get: async () => {
                    const docData = collections[collectionName]?.[docId];
                    return {
                        exists: !!docData,
                        data: () => docData,
                        ref: { parent: { parent: { id: 'mockUserId' } } } // Simplified mock ref
                    };
                },
            }),
        }),
    };
};

jest.mock('@/lib/firebase/server', () => ({ // Adjust path as needed
    getFirebaseAdminApp: jest.fn(() => ({
        firestore: () => mockFirestore({
            projects: {
                proj1: { name: 'Test Project', status: 'active', userId: 'mockUserId' } // Ensure necessary fields
            }
        })
    }))
}));


// Warmup function to account for cold starts
const warmupFlow = async () => {
  try {
      console.log("Warming up flow...");
      await runFlow(projectReportFlow, { projectId: 'proj1' }); // Pass input object
      console.log("Warmup complete.");
  } catch (error) {
      console.error("Warmup failed:", error);
      // Decide if warmup failure should block tests
  }
};

describe('Performance Benchmarking', () => {
  // Run warmup once before all tests in this suite
  beforeAll(async () => {
    await warmupFlow();
  }, 30000); // Extended timeout for warmup

  // Dynamically calculate Jest timeout based on SLA and samples
  const jestTimeout = PERF_SLA * PERF_SAMPLE_SIZE * 2; // Add buffer

  test(`Project Report Flow meets ${PERF_SLA}ms SLA (${PERF_SAMPLE_SIZE} samples)`, async () => {
    const durations: number[] = [];
    let successes = 0;
    let failures = 0;

    for (let i = 0; i < PERF_SAMPLE_SIZE; i++) {
      const start = performance.now();
      try {
        await runFlow(projectReportFlow, { projectId: 'proj1' }); // Pass input object
        durations.push(performance.now() - start);
        successes++;
      } catch (error) {
          console.error(`Performance test run ${i + 1} failed:`, error);
          failures++;
          // Optionally record a high duration or specific failure metric
          // durations.push(PERF_SLA * 10); // Example: Record high duration on failure
      }
    }

    const avgDuration = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
    const maxDuration = durations.length > 0 ? Math.max(...durations) : 0;

    // Log results clearly
    console.log("\n--- Performance Test Results: Project Report Flow ---");
    console.table({
await trackMetric("test_duration", duration);

      'SLA Threshold (ms)': PERF_SLA,
      'Sample Size': PERF_SAMPLE_SIZE,
      'Successful Runs': successes,
      'Failed Runs': failures,
      'Average Duration (ms)': avgDuration.toFixed(2),
      'Max Duration (ms)': maxDuration.toFixed(2),
      'SLA Met': maxDuration <= PERF_SLA && failures === 0 ? '✅ Yes' : '❌ No',
    });
    console.log("----------------------------------------------------");


    // Send metrics to monitoring service (if configured)
    await trackAIMetrics({
        testName: 'project_report_flow',
        durations,
        thresholds: { sla: PERF_SLA },
        avgDuration: avgDuration,
        maxDuration: maxDuration,
        success: maxDuration <= PERF_SLA && failures === 0, // Overall success based on SLA and errors
    });


    // Assertions
    expect(failures).toBe(0); // Expect no failed runs
    expect(maxDuration).toBeLessThanOrEqual(PERF_SLA); // Check against SLA

  }, jestTimeout); // Use calculated Jest timeout

  // Add more performance tests for other critical flows below
  // test(`Other Flow meets ... SLA`, async () => { ... }, jestTimeout);
});
