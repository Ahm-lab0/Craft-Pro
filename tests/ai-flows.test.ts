// tests/ai-flows.test.ts
import { runFlow } from 'genkit/testing';
import { projectReportFlow } from '../src/ai/flows/project-report.flow';
import { ProjectReportSchema } from '@/types/ai';

jest.mock('../src/lib/firebase', () => ({
  db: mockFirestore({
    projects: {
      proj1: {
        name: 'Test Project',
        status: 'active',
        budget: 150000,
        risks: ['Material delays']
      }
    }
  })
}));

test('generates report with valid structure', async () => {
  const report = await runFlow(projectReportFlow, 'proj1');
  expect(report).toMatchSchema(ProjectReportSchema);
});

test('handles missing project data', async () => {
  jest.resetModules();
  jest.mock('../src/lib/firebase', () => ({
    db: mockFirestore() // Empty mock
  }));

  await expect(runFlow(projectReportFlow, 'invalid-proj'))
    .rejects
    .toThrow('Project not found');
});

test('validates AI output structure', async () => {
  const mockAI = {
    generate: jest.fn().mockResolvedValue({
      text: JSON.stringify({
        summary: "Test",
        risks: [],
        recommendations: []
      })
    })
  };

  jest.doMock('@genkit-ai/googleai', () => ({ googleAI: () => mockAI }));

  const report = await runFlow(projectReportFlow, 'proj1');
  expect(mockAI.generate).toHaveBeenCalled();
  expect(report.recommendations).toBeInstanceOf(Array);
});
