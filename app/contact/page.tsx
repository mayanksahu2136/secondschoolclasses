import type { Metadata } from 'next';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import Link from 'next/link';
import { Phone, Mail, MapPin, Clock, ArrowRight, Sparkles, Users, CheckCircle2, Target, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { getCourseBySlug, getWebsiteSettings } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Contact Second School Classes for admissions and counselling. Call, email or submit an enquiry - our team responds within one working day.',
  alternates: { canonical: '/contact' },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Contact Us | Second School Classes',
    description: 'Get in touch for admissions, counselling, and course information. We respond within 24 hours.',
  },
};

const CONTACT_BENEFITS = [
  { icon: CheckCircle2, text: 'Free academic counselling &amp; diagnostic interaction' },
  { icon: Target, text: 'Small batch allocation matched to student pace' },
  { icon: GraduationCap, text: 'Expert faculty guidance from day one' },
  { icon: Users, text: 'Parent progress tracking &amp; regular updates' },
];

export default async function ContactPage({
  searchParams,
}: {
  searchParams?: { course?: string };
}) {
  const settings = await getWebsiteSettings();
  const courseSlug = typeof searchParams?.course === 'string' ? searchParams.course : '';
  const course = courseSlug ? await getCourseBySlug(courseSlug).catch(() => null) : null;
  const firstGrade = (course?.grades || '').split(',')[0]?.trim() || '';
  const defaultClass = /^Class (6|7|8|9|10|11|12)$/.test(firstGrade) ? firstGrade : '';

  const phone = settings.contact_phone || '';
  const email = settings.contact_email || '';
  const address = settings.contact_address || '';
  const hours = settings.contact_hours || '';
  const mapQuery = encodeURIComponent(settings.contact_map_query || 'Your City, India');

  return (
    <PublicShell initialSettings={settings}>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-primary py-16 lg:py-24">
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-primary/20 blur-3xl" />
        </div>
        <div className="container-wide relative">
          <MotionDiv
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <SectionHeading
              as="h1"
              light
              align="left"
              eyebrow="Contact Us"
              title="Let&apos;s talk about your goals"
              subtitle="Call, visit or send an enquiry - our counselling team responds within one working day."
            />
            <div className="mt-8 flex flex-wrap gap-4">
              {phone && (
                <Link href={`tel:${phone.replace(/\s/g, '')}`} className="inline-flex">
                  <Button size="lg" variant="gold" className="gap-2">
                    <Phone className="h-4 w-4" />
                    Call Now
                  </Button>
                </Link>
              )}
              <Link href={`mailto:${email}`} className="inline-flex">
                <Button size="lg" variant="outlineLight" className="gap-2">
                  <Mail className="h-4 w-4" />
                  Email Us
                </Button>
              </Link>
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* Contact Info & Form */}
      <section className="py-12 lg:py-16">
        <div className="container-wide grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Reveal>
              <Card className="h-full">
                <CardContent className="space-y-5 pt-6">
                  {phone && (
                    <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-start gap-3 group">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                        <Phone className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Phone / WhatsApp</p>
                        <p className="text-sm font-semibold group-hover:text-primary">{phone}</p>
                      </div>
                    </a>
                  )}
                  {email && (
                    <a href={`mailto:${email}`} className="flex items-start gap-3 group">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                        <Mail className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Email</p>
                        <p className="text-sm font-semibold group-hover:text-primary break-all">{email}</p>
                      </div>
                    </a>
                  )}
                  {address && (
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Address</p>
                        <p className="text-sm font-semibold leading-relaxed">{address}</p>
                      </div>
                    </div>
                  )}
                  {hours && (
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                        <Clock className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Working Hours</p>
                        <p className="text-sm font-semibold leading-relaxed">{hours}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </Reveal>
            <Reveal delay={100}>
              <div className="mt-6 overflow-hidden rounded-2xl border shadow-sm">
                <iframe
                  title="Second School Classes location map"
                  src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
                  className="h-64 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </Reveal>
            <Reveal delay={200}>
              <div className="mt-6 space-y-3">
                {CONTACT_BENEFITS.map((benefit, i) => (
                  <MotionLi
                    key={benefit.text}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.4, delay: i * 0.08 }}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                      <benefit.icon className="h-3 w-3" />
                    </span>
                    <span dangerouslySetInnerHTML={{ __html: benefit.text }} />
                  </MotionLi>
                ))}
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-3">
            <Reveal delay={80}>
              <Card>
                <CardContent className="pt-6">
                  <h2 className="text-2xl font-extrabold">Admission Enquiry Form</h2>
                  <p className="mt-1 text-[14px] text-muted-foreground">
                    Fields marked with * are required. We will use your details only to respond to this enquiry.
                  </p>
                  <div className="mt-6">
                    <EnquiryForm
                      sourcePage={courseSlug ? `contact:${courseSlug}` : 'contact'}
                      defaultClass={defaultClass}
                    />
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}