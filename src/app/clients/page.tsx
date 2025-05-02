// app/clients/page.tsx
import { ClientList } from "./components/client-list"; // Import the ClientList component
import { Button } from "@/components/ui/button"; // Import Button
import { PlusCircle } from "lucide-react"; // Import icon
import Link from "next/link"; // Import Link
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"; // Assuming DashboardLayout exists

export default function ClientsPage() {
  // Removed auth checks here, ClientList handles its own loading/auth state
  return (
     <DashboardLayout>
      <div className="container mx-auto py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-primary">Clients</h1>
          <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <Link href="/clients/new">
              <PlusCircle className="mr-2 h-4 w-4" /> Add New Client
            </Link>
          </Button>
        </div>
        {/* ClientList now handles fetching and states internally */}
        <ClientList />
      </div>
    </DashboardLayout>
  );
}
