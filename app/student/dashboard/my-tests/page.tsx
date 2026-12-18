import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublishedTests } from '@/lib/queries';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ClipboardCheck } from 'lucide-react';
import { StudentAttemptHistory } from '@/components/student/student-portal-widgets';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My Tests' };

export default async function MyTestsPage() {
  const tests = await getPublishedTests();

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold">My Tests</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Attempt available tests. Each test allows one attempt; scoring is evaluated on the server.
      </p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tests.map((t: any) => (
          <Card key={t.id} className="flex h-full flex-col">
            <CardContent className="flex flex-1 flex-col gap-3 pt-5">
              {t.series_title && (
                <p className="text-[11px] font-bold uppercase tracking-wide text-secondary">
                  {t.series_title}
                </p>
              )}
              <h3 className="text-[15px] font-extrabold leading-snug">{t.title}</h3>
              <div className="flex flex-wrap gap-1.5">
                {t.class_label && <Badge variant="secondary" className="text-[11px] font-semibold">{t.class_label}</Badge>}
                {t.subject && <Badge variant="secondary" className="text-[11px] font-semibold">{t.subject}</Badge>}
              </div>
              <p className="flex-1 text-[13px] text-muted-foreground">
                {t.duration_minutes} minutes - {t.total_marks} marks
              </p>
              <Link href={`/test-series/${t.id}`}>
                <Button className="w-full font-bold">
                  <ClipboardCheck className="h-4 w-4" /> Start Test
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
        {tests.length === 0 && (
          <p className="text-sm text-muted-foreground">No tests available yet.</p>
        )}
      </div>
      <StudentAttemptHistory />
    </div>
  );
}
