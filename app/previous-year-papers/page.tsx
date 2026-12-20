import type { Metadata } from 'next';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { PageHero } from '@/components/site/page-hero';
import { Reveal } from '@/components/site/reveal';
import { PaperLibrary } from '@/components/site/paper-library';
import { getPublishedQuestionPapers } from '@/lib/queries';
import { ArrowRight, Sparkles, FileText, GraduationCap, Download, BookOpen, Clock, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Previous Year Question Papers',
  description:
    'Browse and download previous year question papers by class, subject, board and year. PDF previews and downloads available.',
  alternates: { canonical: '/previous-year-papers' },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Previous Year Papers | Second School Classes',
    description: 'Practice with real exam patterns. Filter by class, subject, board, year and paper type.',
  },
};

const PAPER_BENEFITS = [
  { icon: CheckCircle2, title: 'Real Exam Patterns', desc: 'Actual board and school exam papers for authentic practice.' },
  { icon: CheckCircle2, title: 'Organised by Topic', desc: 'Filter by class, subject, board, year, and paper type.' },
  { icon: CheckCircle2, title: 'Instant PDF Access', desc: 'Preview online or download for offline practice anytime.' },
  { icon: CheckCircle2, title: 'Solution Keys', desc: 'Many papers include marking schemes and answer keys.' },
];

export default async function PapersPage() {
  const papers = await getPublishedQuestionPapers();

  return (
    <PublicShell>
      <PageHero
        eyebrow="Learning Resources"
        title="Previous Year Question Papers"
        subtitle="Practice with real exam patterns. Filter by class, subject, board, year, and paper type — then preview or download."
        imageSrc="/images/ssc/banner-library.jpg"
        imageAlt="Previous year question papers and academic library shelves"
      >
        <Link href="/test-series">
          <Button size="lg" variant="gold">
            Try Online Tests <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link href="/study-material">
          <Button size="lg" variant="outlineLight">
            <BookOpen className="h-4 w-4" />
            Study Material
          </Button>
        </Link>
      </PageHero>

      {/* Benefits Section */}
      <section className="bg-muted/40 py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow="Why practice with PYQs"
              title="Real practice for real results"
              subtitle="Previous year papers are the most effective way to understand exam patterns and build confidence."
            />
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PAPER_BENEFITS.map((benefit, i) => (
                <MotionDiv
                  key={benefit.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex gap-3 rounded-2xl border bg-card p-5 transition-all duration-300 hover:border-primary/30 hover:shadow-card-hover">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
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

      {/* Papers Library */}
      <section className="py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <PaperLibrary papers={papers} />
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center rounded-3xl border bg-gradient-to-r from-primary via-slate-900 to-primary p-8 sm:p-12 text-white">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Want to test your preparation?</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-200/80">
                Take our online test series with timed mock tests, instant results, and detailed answer analysis.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/test-series">
                  <Button size="lg" variant="gold" className="gap-2 w-full sm:w-auto">
                    Start Test Series <ArrowRight className="h-4 w-4" />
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