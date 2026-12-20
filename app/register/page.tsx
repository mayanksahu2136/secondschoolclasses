import type { Metadata } from 'next';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import Link from 'next/link';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getWebsiteSettings } from '@/lib/queries';
import { ArrowRight, Sparkles, Users, GraduationCap, Shield, CheckCircle2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admission Application',
  description: 'Apply for admission to Second School Classes (Class 6–12). Free counselling, small batches, expert faculty.',
  alternates: { canonical: '/register' },
};

const ADMISSION_BENEFITS = [
  { icon: CheckCircle2, text: 'Free academic counselling &amp; diagnostic interaction' },
  { icon: CheckCircle2, text: 'Small batch allocation matched to student pace' },
  { icon: CheckCircle2, text: 'Expert faculty guidance from day one' },
  { icon: CheckCircle2, text: 'Parent progress tracking &amp; regular updates' },
];

export default async function AdmissionApplicationPage() {
  const settings = await getWebsiteSettings();
  return (
    <PublicShell initialSettings={settings}>
      <section className="relative overflow-hidden bg-primary py-14 lg:py-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-primary/20 blur-3xl" />
        </div>
        <div className="container-wide relative">
          <MotionDiv
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl"
          >
            <SectionHeading
              as="h1"
              light
              align="center"
              eyebrow="Admissions Open 2025–26"
              title="Admission Application"
              subtitle="Submit student and guardian details. Portal login is activated after approval."
            />
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {ADMISSION_BENEFITS.map((benefit, i) => (
                <MotionLi
                  key={benefit.text}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: 0.2 + i * 0.08 }}
                  className="flex items-center gap-2 text-sm text-white/80"
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/20 text-gold">
                    <benefit.icon className="h-3 w-3" />
                  </span>
                  <span dangerouslySetInnerHTML={{ __html: benefit.text }} />
                </MotionLi>
              ))}
            </div>
          </MotionDiv>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-wide max-w-2xl">
          <MotionDiv
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card>
              <CardContent className="p-6 sm:p-8">
                <EnquiryForm sourcePage="admission-application" />
                <div className="mt-5 flex justify-center gap-4 border-t pt-4 text-xs text-muted-foreground">
                  <Link href="/login" className="font-bold text-primary hover:underline">Student Login</Link>
                  <Link href="/parent/login" className="font-bold text-primary hover:underline">Parent Login</Link>
                </div>
              </CardContent>
            </Card>

            <div className="mt-8 grid gap-4 text-center">
              <Link href="/classes">
                <Button variant="outline" className="w-full gap-2">
                  <Sparkles className="h-4 w-4" />
                  Explore Courses
                </Button>
              </Link>
              <Link href="/test-series">
                <Button variant="outline" className="w-full gap-2">
                  <GraduationCap className="h-4 w-4" />
                  View Test Series
                </Button>
              </Link>
              <Link href="/contact?enquiry=true">
                <Button variant="outline" className="w-full gap-2">
                  <Users className="h-4 w-4" />
                  Contact Us
                </Button>
              </Link>
            </div>
          </MotionDiv>
        </div>
      </section>
    </PublicShell>
  );
}