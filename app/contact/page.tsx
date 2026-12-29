import type { Metadata } from 'next';
import { MotionLi } from '@/components/site/motion-elements';
import Link from 'next/link';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Instagram,
  Facebook,
  Users,
  CheckCircle2,
  Target,
  GraduationCap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PublicShell } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { WhatsAppIcon } from '@/components/site/floating-contact';
import { getCourseBySlug, getWebsiteSettings } from '@/lib/queries';
import { SSC_CONTACT, buildTelHref, buildWhatsAppHref } from '@/lib/site-contact';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Contact Second School Classes in Preetam Nagar, Prayagraj for CBSE & ICSE tuition, computer courses, and admissions. Call or WhatsApp +91 78449 97666.',
  alternates: { canonical: '/contact' },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Contact Us | Second School Classes, Prayagraj',
    description:
      'MIG 88, Preetam Nagar Colony, Prayagraj. Call or WhatsApp +91 78449 97666 for admissions and batch details.',
  },
};

const CONTACT_BENEFITS = [
  { icon: CheckCircle2, text: 'CBSE & ICSE tuition (Pre-Nursery/LKG to Class 12)' },
  { icon: Target, text: 'Regular tests, doubt support & small focused batches' },
  { icon: GraduationCap, text: 'Spoken English, typing & computer courses (NIELIT O Level, Python, Web)' },
  { icon: Users, text: 'Online & offline options — confirm batch timings before visiting' },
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

  const phone = settings.contact_phone || SSC_CONTACT.phone;
  const email = settings.contact_email || SSC_CONTACT.email;
  const address = settings.contact_address || SSC_CONTACT.address;
  const hours = settings.contact_hours || SSC_CONTACT.hours;
  const mapQuery = encodeURIComponent(settings.contact_map_query || SSC_CONTACT.mapQuery);
  const telHref = buildTelHref(phone);
  const whatsappHref = buildWhatsAppHref(phone, settings.social_whatsapp);
  const instagram = settings.social_instagram || SSC_CONTACT.instagram;
  const facebook = settings.social_facebook || SSC_CONTACT.facebook;

  return (
    <PublicShell initialSettings={settings}>
      {/* Contact Info & Form */}
      <section className="py-10 lg:py-16">
        <div className="container-wide">
          <h1 className="mb-8 font-display text-3xl font-semibold tracking-tight text-foreground lg:text-4xl">
            Contact Us
          </h1>
          <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Reveal>
              <Card className="h-full">
                <CardContent className="space-y-5 pt-6">
                  <div className="space-y-3">
                    <a href={telHref} className="flex items-start gap-3 group">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                        <Phone className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Phone / WhatsApp</p>
                        <p className="text-sm font-semibold group-hover:text-primary">{phone}</p>
                      </div>
                    </a>
                    <div className="flex flex-wrap gap-2 pl-14">
                      <a href={telHref}>
                        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs font-bold">
                          <Phone className="h-3.5 w-3.5" /> Call
                        </Button>
                      </a>
                      <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                        <Button
                          size="sm"
                          className="h-8 gap-1.5 bg-[#25D366] text-xs font-bold text-white hover:bg-[#1fb858]"
                        >
                          <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
                        </Button>
                      </a>
                    </div>
                  </div>

                  <a href={`mailto:${email}`} className="flex items-start gap-3 group">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Email</p>
                      <p className="break-all text-sm font-semibold group-hover:text-primary">{email}</p>
                    </div>
                  </a>

                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Address</p>
                      <p className="text-sm font-semibold leading-relaxed">{address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                      <Clock className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Working Hours</p>
                      <p className="text-sm font-semibold leading-relaxed">{hours}</p>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Follow Us</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Second School Classes on Instagram"
                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-pink-400 hover:bg-pink-50 hover:text-pink-700"
                      >
                        <Instagram className="h-4 w-4 text-pink-600" />
                        Instagram
                      </a>
                      <a
                        href={facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Second School Classes on Facebook"
                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Facebook className="h-4 w-4 text-blue-600" />
                        Facebook
                      </a>
                    </div>
                  </div>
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
                    <span>{benefit.text}</span>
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
                    Fields marked with * are required. Confirm current batch seats, demo classes, and updated fees directly with our team.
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
        </div>
      </section>
    </PublicShell>
  );
}