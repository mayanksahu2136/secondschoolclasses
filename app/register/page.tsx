import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { Card, CardContent } from '@/components/ui/card';
import { getWebsiteSettings } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admission Application — Second School Classes',
  description:
    'Apply for admission to Second School Classes (Class 6–12). Student and Parent portal access is activated after office verification.',
  alternates: { canonical: '/register' },
};

export default async function AdmissionApplicationPage() {
  const settings = await getWebsiteSettings();
  return (
    <PublicShell initialSettings={settings}>
      <section className="py-12 lg:py-16">
        <div className="container-wide max-w-4xl">
          <SectionHeading
            as="h1"
            eyebrow="Admissions · 2026–27"
            title="Apply for Admission"
            subtitle="Second School Classes activates Student and Parent OTP portal accounts only after coaching office verification. Submit your details below to begin enrolment."
          />

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <div className="space-y-4">
              <Card>
                <CardContent className="space-y-3 pt-6 text-sm">
                  <div className="flex items-center gap-2 font-extrabold text-primary">
                    <ShieldCheck className="h-5 w-5 text-secondary" />
                    Verified Enrolment Only
                  </div>
                  <p className="text-muted-foreground">
                    To protect student privacy and academic records, unauthorized public account sign-ups are disabled.
                  </p>
                  <ul className="space-y-2 pt-2 text-xs text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      Step 1: Submit this admission application.
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      Step 2: Office confirms batch &amp; fee details.
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      Step 3: Student &amp; Guardian mobiles are activated for OTP login.
                    </li>
                  </ul>
                  <div className="border-t pt-3 text-xs">
                    Already enrolled?{' '}
                    <Link href="/login" className="font-bold text-primary hover:underline">
                      Student Login
                    </Link>
                    {' · '}
                    <Link href="/parent/login" className="font-bold text-primary hover:underline">
                      Parent Login
                    </Link>
                  </div>
                </CardContent>
              </Card>
              <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Homepage
              </Link>
            </div>

            <Card className="lg:col-span-2">
              <CardContent className="p-6 sm:p-8">
                <h2 className="text-lg font-extrabold text-primary">Student &amp; Guardian Application</h2>
                <p className="mb-5 mt-1 text-xs text-muted-foreground">
                  Provide accurate student and guardian contact numbers so we can link both portals upon approval.
                </p>
                <EnquiryForm sourcePage="admission-application" />
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
