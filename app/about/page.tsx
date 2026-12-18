import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BookOpen, ClipboardCheck, HeartHandshake, Target, Users2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { FinalCta } from '@/components/site/final-cta';
import { getWebsiteSettings } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about Second School Classes - our teaching philosophy, mission, vision and why students choose us for structured academic coaching.',
  alternates: { canonical: '/about' },
};

const VALUES = [
  {
    icon: BookOpen,
    title: 'Teaching Methodology',
    text: 'Concept-first lessons, worked examples, guided practice and weekly revision. We teach understanding, not just answers.',
  },
  {
    icon: Users2,
    title: 'Learning Environment',
    text: 'Small, disciplined and encouraging batches where students feel comfortable asking questions and making mistakes.',
  },
  {
    icon: ClipboardCheck,
    title: 'Faculty Approach',
    text: 'Every faculty member tracks individual progress, reviews test performance and shares feedback with parents.',
  },
  {
    icon: HeartHandshake,
    title: 'Why Students Choose Us',
    text: 'Personal attention, honest counselling, structured material and measurable improvement - batch after batch.',
  },
];

export default async function AboutPage() {
  const settings = await getWebsiteSettings();
  const aboutImage =
    settings.about_page_image ||
    'https://images.pexels.com/photos/35745592/pexels-photo-35745592.jpeg?auto=compress&cs=tinysrgb&w=1200';

  return (
    <PublicShell initialSettings={settings}>
      <section className="bg-primary py-14 lg:py-20">
        <div className="container-wide">
          <SectionHeading
            as="h1"
            light
            align="left"
            eyebrow="About Us"
            title={settings.about_page_title || 'The academy behind the results'}
            subtitle={
              settings.about_page_subtitle ||
              'Second School Classes exists to give every school student a second place where they are truly taught - patiently, personally and thoroughly.'
            }
          />
        </div>
      </section>

      <section className="py-14 lg:py-20">
        <div className="container-wide grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-card">
              <Image
                src={aboutImage}
                alt="Teacher and student working together"
                fill
                className="object-cover"
              />
            </div>
          </Reveal>
          <Reveal delay={100} className="space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold">Who We Are</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                {settings.about_intro}
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-extrabold">Our Story</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                {settings.about_history}
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-extrabold">Our Teaching Philosophy</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                {settings.about_philosophy}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-muted/60 py-14 lg:py-20">
        <div className="container-wide grid gap-6 md:grid-cols-2">
          <Reveal>
            <Card className="h-full">
              <CardContent className="pt-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                  <Target className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold">Our Mission</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
                  {settings.about_mission}
                </p>
              </CardContent>
            </Card>
          </Reveal>
          <Reveal delay={100}>
            <Card className="h-full">
              <CardContent className="pt-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-gold">
                  <ArrowRight className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold">Our Vision</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
                  {settings.about_vision}
                </p>
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </section>

      <section className="py-14 lg:py-20">
        <div className="container-wide">
          <Reveal>
            <SectionHeading eyebrow="How We Work" title="What makes the difference" />
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 60}>
                <div className="flex h-full gap-4 rounded-2xl border bg-card p-6">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                    <v.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-extrabold">{v.title}</h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{v.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div className="mt-12 text-center">
              <Link href="/contact?enquiry=true">
                <Button size="lg">
                  Enquire About Admission <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <FinalCta settings={settings} />
    </PublicShell>
  );
}
