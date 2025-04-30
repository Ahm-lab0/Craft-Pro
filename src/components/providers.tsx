
'use client'; // Mark this component as a Client Component

import React from 'react';
import { AuthProvider } from '@/contexts/auth-context';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n'; // Import your i18n configuration

/**
 * Wraps client-side context providers (Auth, i18n) for use in the root layout.
 * This prevents issues with using client-specific hooks/context directly in Server Components.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <AuthProvider>
        {children}
      </AuthProvider>
    </I18nextProvider>
  );
}
