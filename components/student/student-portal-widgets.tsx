'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, ClipboardCheck, Trophy, GraduationCap, ArrowRight } from 'lucide-react';
import { getStudentToken } from '@/components/student/auth-forms';
import type { AttemptSummary, StudentEnrollment, StudentProfile } from '@/lib/types';

export function useStudentPortalData() {
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const token = getStudentToken();
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    fetch('/api/student/attempts', {
      headers,
      credentials: 'same-origin',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.student) setStudent(json.student);
        if (Array.isArray(json?.attempts)) setAttempts(json.attempts);
        if (Array.isArray(json?.enrollments)) setEnrollments(json.enrollments);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  return { student, attempts, enrollments, loaded };
}

export function StudentGreeting() {
  const { student } = useStudentPortalData();
  return (
    <>
      Welcome back, {student?.full_name || 'Student'}!
      {student?.class_label ? ` (${student.class_label})` : ''}
    </>
  );
}

export function StudentOverviewWidgets({ availableTestsCount }: { availableTestsCount: number }) {
  const { enrollments, attempts, loaded } = useStudentPortalData();
  const submitted = attempts.filter((a) => a.status === 'submitted');
  const avgPct = submitted.length
    ? Math.round(submitted.reduce((acc, a) => acc + Number(a.percentage || 0), 0) / submitted.length)
    : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <GraduationCap className="h-5 w-5 text-secondary" />
            <p className="mt-2 text-2xl font-extrabold">{loaded ? enrollments.length : '—'}</p>
            <p className="text-xs font-semibold text-muted-foreground">Enrolled Classes</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <ClipboardCheck className="h-5 w-5 text-secondary" />
            <p className="mt-2 text-2xl font-extrabold">{availableTestsCount}</p>
            <p className="text-xs font-semibold text-muted-foreground">Available Tests</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <Trophy className="h-5 w-5 text-secondary" />
            <p className="mt-2 text-2xl font-extrabold">{loaded ? submitted.length : '—'}</p>
            <p className="text-xs font-semibold text-muted-foreground">Tests Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <BookOpen className="h-5 w-5 text-secondary" />
            <p className="mt-2 text-2xl font-extrabold">{loaded && submitted.length ? `${avgPct}%` : '—'}</p>
            <p className="text-xs font-semibold text-muted-foreground">Average Score</p>
          </CardContent>
        </Card>
      </div>

      {loaded && enrollments.length > 0 && (
        <div>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <GraduationCap className="h-5 w-5 text-secondary" /> My Enrolled Classes
            </h2>
            <Link href="/student/dashboard/classes" className="text-[13px] font-semibold text-secondary hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {enrollments.slice(0, 3).map((e) => (
              <Card key={e.id}>
                <CardContent className="pt-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[15px] font-extrabold leading-snug">{e.course_title}</h3>
                    <Badge variant="secondary" className="capitalize text-[11px]">{e.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[e.course_grades, e.course_mode].filter(Boolean).join(' · ')}
                  </p>
                  {e.course_slug && (
                    <Link href={`/classes/${e.course_slug}`} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline">
                      Open Programme <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentAttemptHistory() {
  const { attempts, loaded } = useStudentPortalData();

  if (!loaded) return null;

  return (
    <section className="mt-10">
      <h2 className="flex items-center gap-2 text-lg font-extrabold">
        <Trophy className="h-5 w-5 text-secondary" /> Past Test Attempts &amp; Results
      </h2>
      {attempts.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          You have not attempted any tests yet. Pick a test above to get started.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {attempts.map((a) => (
            <Card key={a.id}>
              <CardContent className="pt-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[14.5px] font-extrabold leading-snug">{a.test_title}</h3>
                  <Badge variant={a.status === 'submitted' ? 'default' : 'secondary'} className="text-[11px]">
                    {a.status === 'submitted' ? `${Math.round(a.percentage)}%` : a.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[a.class_label, a.subject].filter(Boolean).join(' · ')}
                </p>
                {a.status === 'submitted' && (
                  <p className="mt-2 text-xs font-semibold text-foreground">
                    Score: {a.score} / {a.total_marks} ({a.correct_count} correct, {a.wrong_count} wrong)
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

export function StudentEnrolledClassesList() {
  const { enrollments, loaded } = useStudentPortalData();

  if (!loaded) {
    return <p className="text-sm text-muted-foreground">Loading your enrolled classes…</p>;
  }
  if (enrollments.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <p className="text-sm font-semibold text-muted-foreground">
            No formal batch enrollments assigned to your account yet.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Browse available programmes below or contact the academy office to assign your batch.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {enrollments.map((e) => (
        <Card key={e.id}>
          <CardContent className="space-y-2 pt-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[15px] font-extrabold">{e.course_title}</h3>
              <Badge variant={e.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                {e.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {[e.course_grades, e.course_mode].filter(Boolean).join(' · ')}
            </p>
            {e.notes && <p className="text-xs text-muted-foreground">{e.notes}</p>}
            {e.course_slug && (
              <Link href={`/classes/${e.course_slug}`} className="inline-block pt-1">
                <Button size="sm" variant="outline">View Syllabus &amp; Schedule</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
