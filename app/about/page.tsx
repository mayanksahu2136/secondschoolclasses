import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import { ArrowRight, BookOpen, ClipboardCheck, HeartHandshake, Target, Users2, Sparkles, Award, Shield, Brain } from 'lucide-react';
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
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'About Us | Second School Classes',
    description: 'Our teaching philosophy, mission, vision and why students choose us for structured academic coaching.',
  },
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

const EXTENDED_VALUES = [
  {
    icon: Shield,
    title: 'Safe & Supportive',
    text: 'Zero-tolerance for bullying, regular well-being check-ins, and a culture of mutual respect.',
  },
  {
    icon: Brain,
    title: 'Science-Backed Methods',
    text: 'Spaced repetition, active recall, and interleaved practice built into every lesson plan.',
  },
  {
    icon: Award,
    title: 'Proven Results',
    text: 'Consistent topper production across board exams and competitive foundations year after year.',
  },
  {
    icon: Sparkles,
    title: 'Continuous Innovation',
    text: 'Regular curriculum updates, new tech integration, and faculty development programs.',
  },
];

export default async function AboutPage() {
  const settings = await getWebsiteSettings();
  const aboutImage =
    settings.about_page_image ||
    'https://images.pexels.com/photos/35745592/pexels-photo-35745592.jpeg?auto=compress&cs=tinysrgb&w=1200';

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
              eyebrow="About Us"
              title={settings.about_page_title || 'The academy behind the results'}
              subtitle={
                settings.about_page_subtitle ||
                'Second School Classes exists to give every school student a second place where they are truly taught - patiently, personally and thoroughly.'
              }
            />
          </MotionDiv>
        </div>
      </section>

      {/* Story & Image */}
      <section className="py-16 lg:py-24">
        <div className="container-wide grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-card-elevated ring-1 ring-border">
                <Image
                  src={aboutImage}
                  alt="Teacher and student working together at Second School Classes"
                  fill
                  className="object-cover"
                />
              </div>
              <div className="mt-4 sm:absolute sm:-bottom-5 sm:-right-5 sm:mt-0 sm:max-w-[260px]">
                <MotionDiv
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card-elevated"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-primary">Student &amp; Parent Sync</p>
                    <p className="text-xs text-muted-foreground">Attendance, scores &amp; feedback in one place</p>
                  </div>
                </MotionDiv>
              </div>
            </div>
          </Reveal>
          <Reveal delay={100} className="space-y-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Who We Are</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                {settings.about_intro}
              </p>
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Our Story</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                {settings.about_history}
              </p>
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Our Teaching Philosophy</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                {settings.about_philosophy}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-muted/40 py-16 lg:py-24">
        <div className="container-wide grid gap-6 md:grid-cols-2">
          <Reveal>
            <Card className="h-full border-primary/20">
              <CardContent className="pt-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/8 text-primary">
                  <Target className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-xl font-extrabold">Our Mission</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
                  {settings.about_mission}
                </p>
              </CardContent>
            </Card>
          </Reveal>
          <Reveal delay={100}>
            <Card className="h-full border-gold/20">
              <CardContent className="pt-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/15 text-gold">
                  <ArrowRight className="h-6 w-6" />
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

      {/* Core Values */}
      <section className="py-16 lg:py-24">
        <div className="container-wide">
          <Reveal>
            <SectionHeading eyebrow="How We Work" title="What makes the difference" />
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {VALUES.map((v, i) => (
                <MotionDiv
                  key={v.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex h-full gap-4 rounded-2xl border bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-card-hover">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                      <v.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-extrabold">{v.title}</h3>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{v.text}</p>
                    </div>
                  </div>
                </MotionDiv>
              ))}
            </div>
          </Reveal>
          <Reveal delay={200}>
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {EXTENDED_VALUES.map((v, i) => (
                <MotionDiv
                  key={v.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex h-full gap-4 rounded-2xl border bg-card p-6 transition-all duration-300 hover:border-gold/30 hover:shadow-[0_0_30px_rgba(245,158,11,0.15)]">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
                      <v.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-extrabold">{v.title}</h3>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{v.text}</p>
                    </div>
                  </div>
                </MotionDiv>
              ))}
            </div>
          </Reveal>
          <Reveal delay={300}>
            <div className="mt-12 text-center">
              <Link href="/contact?enquiry=true">
                <Button size="lg" className="gap-2">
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