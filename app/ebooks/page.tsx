import type { Metadata } from 'next';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { EbookLibrary } from '@/components/site/resource-libraries';
import { getPublishedEbooks } from '@/lib/queries';
import { ArrowRight, Sparkles, GraduationCap, BookOpen, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Ebooks',
  description:
    'Digital ebooks and handbooks curated by Second School Classes faculty. Preview and download PDF-based study guides.',
  alternates: { canonical: '/ebooks' },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Ebooks Library | Second School Classes',
    description: 'Digital handbooks and guides for focused revision. Curated by expert faculty.',
  },
};

const EBOOK_BENEFITS = [
  { icon: CheckCircle2, title: 'Concise Handbooks', desc: 'Focused revision guides covering entire syllabus in compact form.' },
  { icon: CheckCircle2, title: 'Exam Strategy Guides', desc: 'Time management, question selection, and scoring strategies.' },
  { icon: CheckCircle2, title: 'Offline Access', desc: 'Download PDFs for anytime, anywhere study without internet.' },
  { icon: CheckCircle2, title: 'Faculty-Curated', desc: 'Created by teachers who know exactly what examiners look for.' },
];

export default async function EbooksPage() {
  const ebooks = await getPublishedEbooks();

  return (
    <PublicShell>
      {/* Hero Section */}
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
            className="max-w-3xl"
          >
            <SectionHeading
              as="h1"
              light
              align="left"
              eyebrow="Learning Resources"
              title="Digital Ebooks Library"
              subtitle="Digital handbooks and guides for focused revision. Only content the academy owns or has permission to distribute is published here."
            />
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/study-material">
                <Button size="lg" variant="gold" className="gap-2">
                  <BookOpen className="h-4 w-4" />
                  Study Material
                </Button>
              </Link>
              <Link href="/test-series">
                <Button size="lg" variant="outlineLight" className="gap-2">
                  Practice Tests
                </Button>
              </Link>
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="bg-muted/40 py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow="Why digital ebooks"
              title="Smart revision tools"
              subtitle="Designed for the final stretch of exam preparation when time is precious."
            />
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {EBOOK_BENEFITS.map((benefit, i) => (
                <MotionDiv
                  key={benefit.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex gap-3 rounded-2xl border bg-card p-5 transition-all duration-300 hover:border-primary/30 hover:shadow-card-hover">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green/10 text-green">
                      <benefit.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-extrabold">{benefit.title}</h3>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{benefit.desc}</p>
                    </div>
                  </div>
                </MotionDiv>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Ebooks Library */}
      <section className="py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <EbookLibrary ebooks={ebooks} />
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center rounded-3xl border bg-gradient-to-r from-primary via-slate-900 to-primary p-8 sm:p-12 text-white">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Want guided preparation?</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-200/80">
                Our courses include live classes, regular tests, and personal mentoring - everything you need to excel.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/classes">
                  <Button size="lg" variant="gold" className="gap-2 w-full sm:w-auto">
                    Explore Courses <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/contact?enquiry=true">
                  <Button size="lg" variant="outlineLight" className="w-full sm:w-auto">
                    Get Counselling
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}