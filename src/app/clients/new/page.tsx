// app/clients/new/page.tsx
import { ClientForm } from "../components/client-form"; // Import the form component
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"; // Import Card components
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"; // Assuming DashboardLayout exists
import { UserRoundPlus } from "lucide-react"; // Icon

export default function NewClientPage() {
  return (
    <DashboardLayout>
      <div className="container mx-auto py-8 max-w-2xl">
         <Card>
             <CardHeader>
                 <CardTitle className="flex items-center gap-2 text-2xl text-primary">
                     <UserRoundPlus className="h-6 w-6"/> Add New Client
                 </CardTitle>
                 <CardDescription>Enter the details for the new client below.</CardDescription>
             </CardHeader>
             <CardContent>
                 <ClientForm /> {/* Render the form for adding a new client */}
             </CardContent>
         </Card>
      </div>
    </DashboardLayout>
  );
}
