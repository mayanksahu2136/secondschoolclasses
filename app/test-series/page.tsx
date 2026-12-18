import type { Metadata } from 'next';
import { Clock, FileQuestion, BookOpen, GraduationCap } from 'lucide-react';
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
};

export default async function TestSeriesPage() {
  const tests = await getPublishedTests();

  return (
    <PublicShell>
      <section className="bg-primary py-14 lg:py-20">
        <div className="container-wide">
          <SectionHeading
            as="h1"
            light
            align="left"
            eyebrow="Learning Resources"
            title="Test Series"
            subtitle="Attempt online practice tests with a live timer, automatic evaluation and complete answer analysis. Scoring and timing are validated on our servers."
          />
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            {tests.length === 0 ? (
              <div className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
                <GraduationCap className="mx-auto h-10 w-10 text-primary/30" />
                <p className="mt-3 font-semibold text-muted-foreground">
                  No tests published yet. Please check back soon.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {tests.map((t: any) => (
                  <Card key={t.id} className="flex h-full flex-col">
                    <CardContent className="flex flex-1 flex-col gap-3 pt-6">
                      {t.series_title && (
                        <p className="text-xs font-bold uppercase tracking-wide text-secondary">
                          {t.series_title}
                        </p>
                      )}
                      <h3 className="text-lg font-extrabold leading-snug">{t.title}</h3>
                      <p className="line-clamp-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">
                        {t.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {t.class_label && (
                          <Badge variant="secondary" className="font-semibold">
                            <GraduationCap className="mr-1 h-3 w-3" /> {t.class_label}
                          </Badge>
                        )}
                        {t.subject && (
                          <Badge variant="secondary" className="font-semibold">
                            <BookOpen className="mr-1 h-3 w-3" /> {t.subject}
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
                        <Button className="w-full font-bold">Start Test</Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
