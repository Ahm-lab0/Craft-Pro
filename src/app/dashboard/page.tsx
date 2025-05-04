// app/dashboard/page.tsx
"use client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'; // Import Card components
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'; // Import Table components
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'; // Import Alert
import { AlertCircle, ArrowUp, ArrowDown, Activity, TrendingUp, List } from 'lucide-react'; // Import icons
import { ProjectProfitabilityChart } from '@/components/ProjectProfitabilityChart'; // Import the new chart component

// Assuming reactfire setup provides Firestore functionality
// NOTE: This requires 'reactfire' package and Firebase initialization (which was problematic before).
// Replacing with standard useEffect and Firestore SDK for now.
import { useState, useEffect } from 'react';
import { db, auth } from '@/lib/firebase/config'; // Use standard client SDK
import { collection, query, where, orderBy, getDocs, DocumentData, Timestamp } from 'firebase/firestore'; // Import DocumentData, Timestamp
import { useAuthContext } from '@/contexts/auth-context'; // Use auth context

// Define types for fetched data (adjust based on your actual data structure)
interface EstimateData extends DocumentData {
    id: string;
    status?: string;
    total?: number;
    createdAt?: Timestamp | Date; // Allow both types
    description?: string;
    clientName?: string;
}

interface ProjectData extends DocumentData {
    id: string;
    status?: string;
    createdAt?: Timestamp | Date; // Allow both types
    name?: string;
    estimateTotal?: number; // Add fields needed for profitability chart
    actualCost?: number;
}


// Placeholder components for Metrics and Charts
const MetricCard = ({ title, value, trend }: { title: string; value: number | string; trend: string }) => (
  <Card>
    <CardHeader>
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      <p className={`text-xs text-muted-foreground ${trend.startsWith('+') ? 'text-green-600' : trend.startsWith('-') ? 'text-red-600' : ''} flex items-center`}>
        {trend.startsWith('+') && <ArrowUp className="h-3 w-3 mr-1" />}
        {trend.startsWith('-') && <ArrowDown className="h-3 w-3 mr-1" />}
        {trend}
      </p>
    </CardContent>
  </Card>
);

// ProjectProfitabilityChart component is now imported


export default function DashboardPage() { // Renamed component
   const { user, loading: authLoading } = useAuthContext(); // Get user context
   const [estimates, setEstimates] = useState<EstimateData[] | undefined>(undefined); // Use defined type
   const [projects, setProjects] = useState<ProjectData[] | undefined>(undefined); // Use defined type
   const [loadingData, setLoadingData] = useState(true);
   const [error, setError] = useState<string | null>(null);

   // Helper to convert timestamp safely
    const convertTimestamp = (timestamp: any): Date => {
        if (!timestamp) return new Date(); // Fallback or handle differently
        if (timestamp instanceof Date) return timestamp;
        if (timestamp.toDate && typeof timestamp.toDate === 'function') {
            return timestamp.toDate(); // Convert Firestore Timestamp
        }
        return new Date(); // Fallback for unexpected types
    };


   useEffect(() => {
      const fetchData = async () => {
         if (!user?.uid || !db) {
            if (!authLoading) setError("User not authenticated or database unavailable.");
             setLoadingData(false);
             setEstimates([]);
             setProjects([]);
             return;
         }

         setLoadingData(true);
         setError(null);
         try {
            // Fetch estimates
            const estimatesQuery = query(
               collection(db, 'users', user.uid, 'estimates'),
               orderBy('createdAt', 'desc')
            );
            const estimatesSnapshot = await getDocs(estimatesQuery);
            const fetchedEstimates: EstimateData[] = estimatesSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAt: convertTimestamp(doc.data().createdAt) // Convert timestamp
            } as EstimateData));
            setEstimates(fetchedEstimates);

            // Fetch projects
            const projectsQuery = query(
               collection(db, 'projects'),
               where('userId', '==', user.uid),
               orderBy('createdAt', 'desc')
            );
            const projectsSnapshot = await getDocs(projectsQuery);
            const fetchedProjects: ProjectData[] = projectsSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAt: convertTimestamp(doc.data().createdAt) // Convert timestamp
             } as ProjectData));
            setProjects(fetchedProjects);

         } catch (err: any) {
            console.error("Error fetching report data:", err);
            setError("Failed to load report data.");
            setEstimates([]);
            setProjects([]);
         } finally {
            setLoadingData(false);
         }
      };

      if (!authLoading) { // Fetch data only when auth is resolved
         fetchData();
      }

   }, [user, authLoading]); // Rerun when user or auth loading state changes

   const activeProjectsCount = projects?.filter(p => p.status === 'execution' || p.status === 'control').length || 0; // Calculate active projects

   if (authLoading || loadingData) {
       return (
            <div className="space-y-6">
                 <h1 className="text-2xl font-bold"><Skeleton className="h-8 w-48" /></h1>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Skeleton className="h-28 w-full rounded-lg" />
                    <Skeleton className="h-28 w-full rounded-lg" />
                    <Skeleton className="h-28 w-full rounded-lg" />
                 </div>
                 <Skeleton className="h-72 w-full rounded-lg" />
                 <Card className="p-6">
                    <h2 className="text-xl font-semibold mb-4"><Skeleton className="h-6 w-1/3" /></h2>
                    <Skeleton className="h-40 w-full" />
                 </Card>
            </div>
       );
   }

   if (error) {
      return (
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4"/>
            <AlertTitle>Error Loading Reports</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
         </Alert>
      );
   }


  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Business Insights</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Total Estimates"
          value={estimates?.length ?? 0}
          trend="+0% vs last month" // Placeholder trend
        />
        <MetricCard
          title="Active Projects"
          value={activeProjectsCount}
          trend="0 overdue" // Placeholder trend
        />
        {/* Add more metric cards (e.g., Total Revenue, Acceptance Rate) */}
         <MetricCard
          title="Total Revenue (Accepted)"
          // Calculate revenue from accepted estimates (needs estimate structure)
          value={`$${(estimates?.filter(e => e.status === 'accepted').reduce((sum, e) => sum + (e.total || 0), 0) || 0).toFixed(2)}`}
          trend="+0%" // Placeholder trend
        />
      </div>

      {/* Render the ProjectProfitabilityChart component */}
      <ProjectProfitabilityChart projects={projects} />

      <Card>
        <CardHeader>
            <CardTitle className="text-xl font-semibold flex items-center">
                 <List className="mr-2 h-5 w-5 text-primary" /> Recent Activity
            </CardTitle>
            <CardDescription>Overview of recent estimates and projects.</CardDescription>
        </CardHeader>
        <CardContent>
            {(!estimates || estimates.length === 0) && (!projects || projects.length === 0) ? (
                <p className="text-muted-foreground text-center py-4">No recent activity found.</p>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Name/Description</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Date</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {/* Combine and sort estimates/projects by date? Or show separate lists */}
                        {/* Example showing recent estimates */}
                        {estimates?.slice(0, 5).map((item) => (
                            <TableRow key={`est-${item.id}`}>
                            <TableCell>Estimate</TableCell>
                            <TableCell>{item.description || item.clientName}</TableCell>
                            <TableCell>{item.status}</TableCell>
                            {/* Safely call toLocaleDateString */}
                            <TableCell className="text-right">{item.createdAt instanceof Date ? item.createdAt.toLocaleDateString() : 'Invalid Date'}</TableCell>
                            </TableRow>
                        ))}
                         {/* Example showing recent projects */}
                         {projects?.slice(0, 5).map((item) => (
                            <TableRow key={`proj-${item.id}`}>
                            <TableCell>Project</TableCell>
                            <TableCell>{item.name}</TableCell>
                            <TableCell>{item.status}</TableCell>
                            {/* Safely call toLocaleDateString */}
                            <TableCell className="text-right">{item.createdAt instanceof Date ? item.createdAt.toLocaleDateString() : 'Invalid Date'}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}
        </CardContent>
      </Card>
    </div>
  );
}