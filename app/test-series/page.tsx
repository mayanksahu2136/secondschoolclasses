import type { Metadata } from 'next';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import { Clock, FileQuestion, BookOpen, GraduationCap, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { getPublishedTests } from '@/lib/queries';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Test Series',
  description:
    'Online test series for Class 6-12 with timers, instant results and detailed answer analysis. Attempt tests directly in the browser.',
  alternates: { canonical: '/test-series' },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Test Series | Second School Classes',
    description: 'Online test series with live timer, automatic evaluation and complete answer analysis.',
  },
};

const TEST_BENEFITS = [
  { icon: CheckCircle2, title: 'Instant Results', desc: 'Get your score immediately after submission with detailed breakdown.' },
  { icon: CheckCircle2, title: 'Timer & Analytics', desc: 'Live countdown timer with section-wise time management insights.' },
  { icon: CheckCircle2, title: 'Answer Explanations', desc: 'Detailed solutions for every question to learn from mistakes.' },
  { icon: CheckCircle2, title: 'Performance History', desc: 'Track your progress over time with comprehensive analytics.' },
  { icon: CheckCircle2, title: 'Exam Simulation', desc: 'Real exam interface with negative marking and time pressure.' },
  { icon: CheckCircle2, title: 'Access Anywhere', desc: 'Take tests on desktop, tablet, or mobile - no app required.' },
];

export default async function TestSeriesPage() {
  const tests = await getPublishedTests();

  return (
    <PublicShell>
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
              eyebrow="Learning Resources"
              title="Test Series"
              subtitle="Attempt online practice tests with a live timer, automatic evaluation and complete answer analysis. Scoring and timing are validated on our servers."
            />
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="#tests">
                <Button size="lg" variant="gold" className="gap-2">
                  View All Tests <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/contact?enquiry=true">
                <Button size="lg" variant="outlineLight">Request Custom Test</Button>
              </Link>
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="bg-muted/40 py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow="Why our test series"
              title="Designed for real exam readiness"
              subtitle="Every feature is built to simulate actual exam conditions and provide actionable feedback."
            />
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {TEST_BENEFITS.map((benefit, i) => (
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

      {/* Tests Grid */}
      <section className="py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <div id="tests" className="mt-10">
              {tests.length === 0 ? (
                <div className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
                  <GraduationCap className="mx-auto h-10 w-10 text-primary/30" />
                  <p className="mt-3 font-semibold text-muted-foreground">
                    No tests published yet. Please check back soon.
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Our academic team is preparing new test series for the upcoming session.
                  </p>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {tests.map((t: any, i) => (
                    <MotionDiv
                      key={t.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Card className="flex h-full flex-col overflow-hidden transition-all duration-300 hover:shadow-card-hover hover:border-primary/30">
                        <CardContent className="flex flex-1 flex-col gap-3 pt-6">
                          {t.series_title && (
                            <div className="flex items-center gap-1.5">
                              <Sparkles className="h-3.5 w-3.5 text-gold" />
                              <p className="text-xs font-bold uppercase tracking-wide text-secondary">
                                {t.series_title}
                              </p>
                            </div>
                          )}
                          <h3 className="text-lg font-extrabold leading-snug">{t.title}</h3>
                          <p className="line-clamp-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">
                            {t.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {t.class_label && (
                              <Badge variant="secondary" className="font-semibold gap-1">
                                <GraduationCap className="h-3 w-3" /> {t.class_label}
                              </Badge>
                            )}
                            {t.subject && (
                              <Badge variant="secondary" className="font-semibold gap-1">
                                <BookOpen className="h-3 w-3" /> {t.subject}
                              </Badge>
                            )}
                          </div>
                          <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/70 p-3 text-center">
                            <div>
                              <Clock className="mx-auto h-4 w-4 text-primary" />
                              <p className="mt-1 text-sm font-extrabold">{t.duration_minutes}m</p>
                              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Time</p>
                            </div>
                            <div>
                              <FileQuestion className="mx-auto h-4 w-4 text-primary" />
                              <p className="mt-1 text-sm font-extrabold">{t.total_marks}</p>
                              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Marks</p>
                            </div>
                            <div>
                              <BookOpen className="mx-auto h-4 w-4 text-primary" />
                              <p className="mt-1 text-sm font-extrabold">{t.question_count ?? t.total_marks}</p>
                              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Questions</p>
                            </div>
                          </div>
                          <Link href={`/test-series/${t.id}`} className="mt-1">
                            <Button className="w-full font-bold gap-2">
                              Start Test <ArrowRight className="h-4 w-4" />
                            </Button>
                          </Link>
                        </CardContent>
                      </Card>
                    </MotionDiv>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}