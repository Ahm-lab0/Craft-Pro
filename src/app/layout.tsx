
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/auth-context';
import { Toaster } from "@/components/ui/toaster";
import { I18nextProvider } from 'react-i18next'; // Import I18nextProvider
import i18n from '@/i18n'; // Import your i18n configuration

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'QuoteCraft Pro', // Updated App Name
  description: 'Digitize handwritten job estimates with AI.', // Updated Description
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The 'lang' attribute might be dynamically set based on i18n.language later if needed
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-secondary text-foreground`}>
        {/* Wrap the entire application with I18nextProvider */}
        <I18nextProvider i18n={i18n}>
          <AuthProvider> {/* AuthProvider should be inside I18nextProvider if auth hooks need translations */}
            {children}
            <Toaster /> {/* Add Toaster for notifications */}
          </AuthProvider>
        </I18nextProvider>
      </body>
    </html>
  );
}
