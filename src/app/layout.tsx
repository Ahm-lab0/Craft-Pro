
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { Providers } from '@/components/providers'; // Import the new client provider wrapper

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
        {/* Use the client component wrapper for providers */}
        <Providers>
            {children}
            <Toaster /> {/* Toaster can remain here or be moved into Providers if preferred */}
        </Providers>
      </body>
    </html>
  );
}
