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
    default: 'Second School Classes — Prayagraj | CBSE & ICSE Coaching',
    template: '%s | Second School Classes',
  },
  description:
    'Second School Classes in Preetam Nagar, Prayagraj: CBSE & ICSE school tuition (Pre-Nursery/LKG to Class 12), Spoken English, typing, and computer courses (NIELIT O Level, MS Office, HTML, CSS, JavaScript & Python).',
  icons: {
    icon: '/images/ssc/logo.jpg',
    apple: '/images/ssc/logo.jpg',
  },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Second School Classes — Prayagraj | CBSE & ICSE Coaching',
    description:
      'School tuition (CBSE & ICSE, Pre-Nursery/LKG to Class 12), test series, study materials, and computer courses in Preetam Nagar, Prayagraj.',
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
