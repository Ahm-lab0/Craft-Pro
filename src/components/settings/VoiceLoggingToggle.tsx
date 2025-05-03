'use client';

import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast'; // Use the existing useToast hook
import { useAuthContext } from '@/contexts/auth-context'; // Import auth context to get user token

export default function VoiceLoggingToggle({ initialValue }: { initialValue: boolean }) {
  const [enabled, setEnabled] = useState(initialValue);
  const { toast } = useToast(); // Use the existing toast hook
  const { user } = useAuthContext(); // Get user for authentication

  const handleChange = async (val: boolean) => {
    if (!user) {
        toast({ title: "Authentication Error", description: "You must be logged in to change settings.", variant: "destructive" });
        return;
    }

    setEnabled(val); // Optimistic UI update
    try {
        const token = await user.getIdToken(); // Get Firebase ID token
        const res = await fetch('/api/settings/voice-logging', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`, // Add auth token
            },
            body: JSON.stringify({ voiceLoggingEnabled: val }),
        });

        if (!res.ok) {
             const errorData = await res.json().catch(() => ({})); // Try to parse error response
             throw new Error(errorData.error?.message || `Failed with status ${res.status}`);
        }

        toast({ // Use the existing toast function
            title: "Setting Updated",
            description: `Voice logging ${val ? 'enabled' : 'disabled'}`
        });
    } catch (error: any) {
        toast({ // Use the existing toast function
            title: "Update Failed",
            description: error.message || 'Failed to update voice logging setting.',
            variant: "destructive"
        });
        setEnabled(!val); // Revert optimistic update on error
    }
  };

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
        <div>
            <p className="font-medium">Allow Voice Log Storage</p>
            <p className="text-sm text-muted-foreground">
                Permit storage of voice transcripts and structured data for analytics and model improvement.
            </p>
        </div>
      <Switch
        checked={enabled}
        onCheckedChange={handleChange}
        aria-label="Toggle voice log storage"
        disabled={!user} // Disable if not logged in
       />
    </div>
  );
}
'use client';

import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast'; // Use the existing useToast hook
import { useAuthContext } from '@/contexts/auth-context'; // Import auth context to get user token

export default function VoiceLoggingToggle({ initialValue }: { initialValue: boolean }) {
  const [enabled, setEnabled] = useState(initialValue);
  const { toast } = useToast(); // Use the existing toast hook
  const { user } = useAuthContext(); // Get user for authentication

  const handleChange = async (val: boolean) => {
    if (!user) {
        toast({ title: "Authentication Error", description: "You must be logged in to change settings.", variant: "destructive" });
        return;
    }

    setEnabled(val); // Optimistic UI update
    try {
        const token = await user.getIdToken(); // Get Firebase ID token
        const res = await fetch('/api/settings/voice-logging', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`, // Add auth token
            },
            body: JSON.stringify({ voiceLoggingEnabled: val }),
        });

        if (!res.ok) {
             const errorData = await res.json().catch(() => ({})); // Try to parse error response
             throw new Error(errorData.error?.message || `Failed with status ${res.status}`);
        }

        toast({ // Use the existing toast function
            title: "Setting Updated",
            description: `Voice logging ${val ? 'enabled' : 'disabled'}`
        });
    } catch (error: any) {
        toast({ // Use the existing toast function
            title: "Update Failed",
            description: error.message || 'Failed to update voice logging setting.',
            variant: "destructive"
        });
        setEnabled(!val); // Revert optimistic update on error
    }
  };

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
        <div>
            <p className="font-medium">Allow Voice Log Storage</p>
            <p className="text-sm text-muted-foreground">
                Permit storage of voice transcripts and structured data for analytics and model improvement.
            </p>
        </div>
      <Switch
        checked={enabled}
        onCheckedChange={handleChange}
        aria-label="Toggle voice log storage"
        disabled={!user} // Disable if not logged in
       />
    </div>
  );
}
