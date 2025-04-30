
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from 'lucide-react';

export default function HomePage() {
  return (
    <DashboardLayout>
      <h1 className="text-3xl font-bold mb-6 text-primary">Dashboard</h1>
       <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center text-xl"><FileText className="mr-2 h-5 w-5"/> Welcome to QuoteCraft Pro!</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            This is your central hub for managing estimates. Use the sidebar to navigate between sections.
          </p>
           {/* Add more dashboard widgets or summaries here */}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
