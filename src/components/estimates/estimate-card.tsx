
import type { Quote } from '@/types/quote';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, CheckCircle, Clock, AlertTriangle, QrCode } from 'lucide-react';

interface EstimateCardProps {
  quote: Quote;
  onGenerateQR: (quoteId: string) => void; // Callback to handle QR generation
  qrCodeDataUri?: string | null; // Optional QR code data URI
  isGeneratingQR?: boolean; // Optional flag for loading state
}

export function EstimateCard({ quote, onGenerateQR, qrCodeDataUri, isGeneratingQR }: EstimateCardProps) {
  const getStatusBadgeVariant = (status: Quote['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'accepted':
        return "default"; // Use primary color (Deep Teal) for accepted
      case 'sent':
        return "secondary"; // Use secondary color (Light Gray BG)
      case 'draft':
        return "outline";
      case 'rejected':
        return "destructive";
      default:
        return "outline";
    }
  };

  const getStatusIcon = (status: Quote['status']) => {
     switch (status) {
      case 'accepted':
        return <CheckCircle className="h-4 w-4 mr-1 text-primary" />;
      case 'sent':
        return <Clock className="h-4 w-4 mr-1 text-muted-foreground" />;
       case 'draft':
        return <FileText className="h-4 w-4 mr-1 text-muted-foreground" />;
      case 'rejected':
        return <AlertTriangle className="h-4 w-4 mr-1 text-destructive" />;
      default:
        return <FileText className="h-4 w-4 mr-1 text-muted-foreground" />;
    }
  }

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-200">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-primary flex items-center">
           <FileText className="h-5 w-5 mr-2" /> Estimate for: {quote.clientName}
        </CardTitle>
        <CardDescription>Created: {quote.createdAt.toLocaleDateString()}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm text-muted-foreground line-clamp-2">{quote.description}</p>
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold">
            ${quote.total.toFixed(2)}
          </span>
           <Badge variant={getStatusBadgeVariant(quote.status)} className="capitalize flex items-center">
            {getStatusIcon(quote.status)}
            {quote.status}
          </Badge>
        </div>
         {qrCodeDataUri && (
          <div className="mt-4 flex flex-col items-center">
            <p className="text-sm font-medium mb-2">Client Acceptance QR Code:</p>
            <img src={qrCodeDataUri} alt={`QR Code for ${quote.clientName}`} className="w-32 h-32 border rounded-md" />
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-end">
        {/* Add conditional rendering for QR generation button */}
        {quote.status === 'sent' && !qrCodeDataUri && (
           <Button
            variant="outline"
            size="sm"
            onClick={() => onGenerateQR(quote.id)}
            disabled={isGeneratingQR}
            >
             {isGeneratingQR ? 'Generating...' : <> <QrCode className="mr-2 h-4 w-4"/> Generate QR</>}
          </Button>
        )}
         {/* Add other actions like 'View Details' or 'Edit' if needed */}
         {/* <Button variant="ghost" size="sm">View Details</Button> */}
      </CardFooter>
    </Card>
  );
}
