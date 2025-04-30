
export interface Quote {
  id: string;
  clientName: string;
  description: string;
  total: number;
  status: 'draft' | 'sent' | 'accepted' | 'rejected';
  createdAt: Date;
  // Add other relevant fields as needed
}
