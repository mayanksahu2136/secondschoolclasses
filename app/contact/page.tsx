import type { Metadata } from 'next';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';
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
};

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
      <section className="bg-primary py-14 lg:py-20">
        <div className="container-wide">
          <SectionHeading
            as="h1"
            light
            align="left"
            eyebrow="Contact Us"
            title="Let's talk about your goals"
            subtitle="Call, visit or send an enquiry - our counselling team responds within one working day."
          />
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-wide grid gap-10 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-2">
            <Reveal>
              <Card>
                <CardContent className="space-y-5 pt-6">
                  {phone && (
                    <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-start gap-3 group">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                        <Phone className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Phone</p>
                        <p className="text-sm font-semibold group-hover:text-primary">{phone}</p>
                      </div>
                    </a>
                  )}
                  {email && (
                    <a href={`mailto:${email}`} className="flex items-start gap-3 group">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                        <Mail className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Email</p>
                        <p className="text-sm font-semibold group-hover:text-primary">{email}</p>
                      </div>
                    </a>
                  )}
                  {address && (
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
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
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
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
              <div className="overflow-hidden rounded-2xl border shadow-sm">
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
