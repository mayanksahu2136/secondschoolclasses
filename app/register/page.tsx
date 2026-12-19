import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { Card, CardContent } from '@/components/ui/card';
import { getWebsiteSettings } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admission Application',
  description: 'Apply for admission to Second School Classes (Class 6–12).',
  alternates: { canonical: '/register' },
};

export default async function AdmissionApplicationPage() {
  const settings = await getWebsiteSettings();
  return (
    <PublicShell initialSettings={settings}>
      <section className="py-12 lg:py-16">
        <div className="container-wide max-w-2xl">
          <SectionHeading
            as="h1"
            eyebrow="Admissions"
            title="Admission Application"
            subtitle="Submit student and guardian details. Portal login is activated after approval."
          />

          <Card className="mt-8">
            <CardContent className="p-6 sm:p-8">
              <EnquiryForm sourcePage="admission-application" />
              <div className="mt-5 flex justify-center gap-4 border-t pt-4 text-xs text-muted-foreground">
                <Link href="/login" className="font-bold text-primary hover:underline">Student Login</Link>
                <Link href="/parent/login" className="font-bold text-primary hover:underline">Parent Login</Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </PublicShell>
  );
}
