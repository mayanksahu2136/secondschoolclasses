import './globals.css';
import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Fraunces } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { getSiteUrl } from '@/lib/site-url';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'Second School Classes — Premium Academic Coaching',
    template: '%s | Second School Classes',
  },
  description:
    'Structured classes, expert faculty, test series, previous year papers, study material and ebooks for Class 6-12. Your second school, your first step towards success.',
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Second School Classes — Premium Academic Coaching',
    description:
      'Structured classes, expert faculty, test series and learning resources for Class 6-12.',
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body className="font-sans">
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
