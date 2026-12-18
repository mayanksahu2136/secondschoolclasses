import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getPublishedTests,
  getPublishedStudyMaterials,
  getPublishedAnnouncements,
} from '@/lib/queries';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BookOpen, ClipboardCheck, FileText, Megaphone, Trophy } from 'lucide-react';
import {
  StudentGreeting,
  StudentOverviewWidgets,
  StudentAttemptHistory,
} from '@/components/student/student-portal-widgets';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Student Dashboard' };

export default async function StudentDashboard() {
  const [tests, materials, announcements] = await Promise.all([
    getPublishedTests(),
    getPublishedStudyMaterials(),
    getPublishedAnnouncements(5),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="rounded-3xl bg-primary p-6 text-white sm:p-8">
        <h1 className="text-2xl font-extrabold sm:text-3xl">
          <StudentGreeting />
        </h1>
        <p className="mt-2 max-w-xl text-sm text-white/75">
          Track your classes, attempt online tests, and access all study materials, previous year papers and ebooks.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/student/dashboard/my-tests">
            <Button variant="gold" size="sm">Attempt a Test</Button>
          </Link>
          <Link href="/student/dashboard/materials">
            <Button variant="outlineLight" size="sm">Open Study Material</Button>
          </Link>
          <Link href="/student/dashboard/papers">
            <Button variant="outlineLight" size="sm">PYQ Papers</Button>
          </Link>
        </div>
      </div>

      <StudentOverviewWidgets availableTestsCount={tests.length} />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <ClipboardCheck className="h-5 w-5 text-secondary" /> Available Tests
            </h2>
            <Link href="/student/dashboard/my-tests" className="text-[13px] font-semibold text-secondary hover:underline">
              View all
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {tests.slice(0, 4).map((t: any) => (
              <Card key={t.id}>
                <CardContent className="pt-5">
                  {t.series_title && (
                    <p className="text-[11px] font-bold uppercase tracking-wide text-secondary">
                      {t.series_title}
                    </p>
                  )}
                  <h3 className="mt-1 text-[15px] font-extrabold leading-snug">{t.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {t.class_label && <Badge variant="secondary" className="text-[11px] font-semibold">{t.class_label}</Badge>}
                    {t.subject && <Badge variant="secondary" className="text-[11px] font-semibold">{t.subject}</Badge>}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {t.duration_minutes} min - {t.total_marks} marks
                    </p>
                    <Link href={`/test-series/${t.id}`}>
                      <Button size="sm" variant="outline">Start</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
            {tests.length === 0 && (
              <p className="text-sm text-muted-foreground">No tests published yet.</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <FileText className="h-5 w-5 text-secondary" /> Recent Study Material
            </h2>
            <Link href="/student/dashboard/materials" className="text-[13px] font-semibold text-secondary hover:underline">
              View all
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {materials.slice(0, 4).map((m: any) => (
              <Card key={m.id}>
                <CardContent className="flex items-start gap-3 pt-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/8">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-extrabold leading-snug">{m.title}</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[m.class_label, m.subject, m.chapter].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Megaphone className="h-5 w-5 text-secondary" /> Announcements
          </h2>
          <div className="mt-4 space-y-3">
            {announcements.map((a: any) => (
              <Card key={a.id}>
                <CardContent className="pt-5">
                  <p className="text-[14px] font-extrabold">{a.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{a.body}</p>
                  <p className="mt-2 text-[11px] font-semibold text-muted-foreground">
                    {new Date(a.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </CardContent>
              </Card>
            ))}
            {announcements.length === 0 && (
              <p className="text-sm text-muted-foreground">No announcements yet.</p>
            )}
          </div>

          <div className="mt-6 rounded-2xl border border-gold/40 bg-gold/5 p-4">
            <p className="flex items-center gap-2 text-sm font-extrabold text-[#8a5b00]">
              <Trophy className="h-4 w-4" /> Keep it up!
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#8a5b00]/80">
              Regular practice is the single biggest predictor of exam success. Attempt at least
              one test every week.
            </p>
          </div>
        </section>
      </div>

      <StudentAttemptHistory />
    </div>
  );
}
