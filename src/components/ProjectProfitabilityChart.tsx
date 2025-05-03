// components/ProjectProfitabilityChart.tsx
"use client";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'; // Import ResponsiveContainer
import { Card } from '@/components/ui/card'; // Import Card component

// Define a type for the project data expected by the chart
interface ProjectData {
  id: string;
  name: string;
  estimateTotal?: number; // Optional total from the estimate
  actualCost?: number; // Optional actual cost tracked
  // Add other fields if needed for profitability calculation (e.g., completion date)
}

interface ChartDataPoint {
  name: string;
  profit: number;
}

export function ProjectProfitabilityChart({ projects }: { projects: ProjectData[] | undefined }) {
  // Calculate profit for each project
  const data: ChartDataPoint[] = projects?.map(proj => {
    const estimateTotal = typeof proj.estimateTotal === 'number' ? proj.estimateTotal : 0;
    const actualCost = typeof proj.actualCost === 'number' ? proj.actualCost : null; // Keep null if not available

    // Define profit calculation logic:
    // - If actualCost exists, profit is estimateTotal - actualCost.
    // - If actualCost doesn't exist, profit might be considered 0 or handled differently.
    //   Here, we assume 0 profit if actual cost isn't tracked.
    const profit = actualCost !== null ? estimateTotal - actualCost : 0;

    return {
      name: proj.name || `Project ${proj.id.substring(0, 6)}`, // Use name or fallback to ID
      profit: profit,
    };
  }) || [];

  // Sort data if needed (e.g., by date) before displaying in the chart

  return (
    <Card className="p-4 shadow-sm"> {/* Use ShadCN Card */}
      <h3 className="font-medium mb-4 text-card-foreground">Project Profitability Trend</h3>
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={300}> {/* Make chart responsive */}
          <LineChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <XAxis
                dataKey="name"
                stroke="hsl(var(--muted-foreground))" // Use theme color
                fontSize={12}
                tickLine={false}
                axisLine={false}
                // interval={0} // Show all labels, might need adjustment for many projects
                // angle={-45} // Angle labels if they overlap
                // textAnchor="end"
            />
            <YAxis
                stroke="hsl(var(--muted-foreground))" // Use theme color
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `$${value}`} // Format Y-axis ticks as currency
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--background))', // Use theme colors for tooltip
                borderColor: 'hsl(var(--border))',
                borderRadius: 'var(--radius)',
                fontSize: '12px',
              }}
              formatter={(value: number) => [`$${value.toFixed(2)}`, 'Profit']} // Format tooltip value
            />
            <Line
              type="monotone"
              dataKey="profit"
              stroke="hsl(var(--primary))" // Use primary theme color for line
              strokeWidth={2}
              dot={{ fill: "hsl(var(--primary))", r: 4 }}
              activeDot={{ r: 6, strokeWidth: 2, fill: 'hsl(var(--background))', stroke: 'hsl(var(--primary))' }}
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
         <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm italic">
            No project profitability data available to display.
         </div>
      )}
    </Card>
  );
}
