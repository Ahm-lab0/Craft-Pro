// src/lib/monitoring.ts
import { MetricServiceClient } from '@google-cloud/monitoring';
const client = new MetricServiceClient();
export async function trackMetric(name: string, value: number) {
  await client.createTimeSeries({
    name: client.projectPath('YOUR_PROJECT_ID'),
    timeSeries: [{
      metric: { type: 'custom.googleapis.com/' + name },
      resource: { type: 'global' },
      points: [{ interval: { endTime: { seconds: Date.now()/1000 } }, value: { doubleValue: value } }]
    }]
  });
}
