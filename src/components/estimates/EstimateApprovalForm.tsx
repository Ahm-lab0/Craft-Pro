tsx
import { Check, X } from 'lucide-react';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { getEstimateByToken, updateEstimate } from '@/services/quote';
import { Estimate } from '@/types/estimate-types';

export default function EstimateApprovalForm({
  token,
}: {
  token: string;
}) {
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEstimate = async () => {
      setIsLoading(true);
      try {
        const fetchedEstimate = await getEstimateByToken(token);
        if (!fetchedEstimate) {
          setError('Estimate not found');
        } else {
          setEstimate(fetchedEstimate);
        }
      } catch (err) {
        setError('Failed to fetch estimate');
      } finally {
        setIsLoading(false);
      }
    };

    fetchEstimate();
  }, [token]);

  const handleApprove = async () => {
    if (!estimate) return;
    setIsUpdating(true);
    try {
      await updateEstimate(estimate.id, {
        status: 'approved',
      });
      redirect('/public/estimate/success');
    } catch (err) {
      setError('Failed to update estimate status');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleReject = async () => {
    if (!estimate) return;
    setIsUpdating(true);
    try {
      await updateEstimate(estimate.id, {
        status: 'rejected',
      });
      redirect('/public/estimate/rejected');
    } catch (err) {
      setError('Failed to update estimate status');
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error || !estimate) {
    return <div>{error || 'Estimate not found'}</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Estimate Approval</CardTitle>
      </CardHeader>
      <CardContent>
        <p>
          You are reviewing estimate{' '}
          <Link href={`/estimates/${estimate.id}`}>
            {estimate.id}
          </Link>{' '}
          from {estimate.client?.name || 'Unknown Client'}
        </p>
        <Separator />
        <div className="mt-4">
          <p>Estimate Items:</p>
          <ul>
            {estimate.items.map((item, index) => (
              <li key={index}>
                {item.description} - ${item.price}
              </li>
            ))}
          </ul>
          <p>Total: ${estimate.total}</p>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button variant="destructive" onClick={handleReject} disabled={isUpdating}>
          <X className="mr-2 h-4 w-4" />
          Reject
        </Button>
        <Button onClick={handleApprove} disabled={isUpdating}>
          <Check className="mr-2 h-4 w-4" />
          Approve
        </Button>
      </CardFooter>
    </Card>
  );
}