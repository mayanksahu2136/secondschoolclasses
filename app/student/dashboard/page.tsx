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
import { BookOpen, ClipboardCheck, FileText, Megaphone } from 'lucide-react';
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
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-primary p-5 text-white sm:p-6">
        <h1 className="text-xl font-extrabold sm:text-2xl">
          <StudentGreeting />
        </h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/student/dashboard/my-tests">
            <Button variant="gold" size="sm">Tests</Button>
          </Link>
          <Link href="/student/dashboard/materials">
            <Button variant="outlineLight" size="sm">Study Material</Button>
          </Link>
          <Link href="/student/dashboard/academics">
            <Button variant="outlineLight" size="sm">Timetable &amp; Attendance</Button>
          </Link>
        </div>
      </div>

      <StudentOverviewWidgets availableTestsCount={tests.length} />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <ClipboardCheck className="h-5 w-5 text-secondary" /> Upcoming Tests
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
                      {t.duration_minutes}m · {t.total_marks} marks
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
              <FileText className="h-5 w-5 text-secondary" /> Study Material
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
            <Megaphone className="h-5 w-5 text-secondary" /> Notices
          </h2>
          <div className="mt-4 space-y-3">
            {announcements.map((a: any) => (
              <Card key={a.id}>
                <CardContent className="pt-4">
                  <p className="text-[14px] font-extrabold">{a.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{a.body}</p>
                </CardContent>
              </Card>
            ))}
            {announcements.length === 0 && (
              <p className="text-sm text-muted-foreground">No announcements.</p>
            )}
          </div>
        </section>
      </div>

      <StudentAttemptHistory />
    </div>
  );
}
