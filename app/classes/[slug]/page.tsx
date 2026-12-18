import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
  IndianRupee,
  Layers,
  MonitorSmartphone,
  Users,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PublicShell } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { getCourseBySlug } from '@/lib/queries';

export const dynamic = 'force-dynamic';

async function getCourse(slug: string) {
  return await getCourseBySlug(slug);
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const course = await getCourse(params.slug);
  if (!course) return { title: 'Course Not Found' };
  return {
    title: course.title,
    description: course.description,
    alternates: { canonical: `/classes/${params.slug}` },
  };
}

export default async function CourseDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const course = await getCourse(params.slug);
  if (!course) notFound();

  const subjects: string[] = Array.isArray(course.subjects) ? course.subjects : [];
  const firstGrade = (course.grades || '').split(',')[0]?.trim() || '';
  const validDefaultClass = /^Class (6|7|8|9|10|11|12)$/.test(firstGrade) ? firstGrade : '';

  return (
    <PublicShell>
      <section className="bg-primary py-12 lg:py-16">
        <div className="container-wide">
          <Link
            href="/classes"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> All Classes
          </Link>
          <div className="mt-6 grid items-center gap-10 lg:grid-cols-2">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge className="border-white/25 bg-white/10 text-white">
                  {course.mode === 'hybrid'
                    ? 'Online + Offline'
                    : course.mode === 'online'
                      ? 'Online'
                      : 'Offline'}
                </Badge>
                {course.category && (
                  <Badge className="border-white/25 bg-white/10 text-white">
                    {course.category}
                  </Badge>
                )}
              </div>
              <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">
                {course.title}
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/80">
                {course.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {subjects.map((s: string) => (
                  <Badge key={s} variant="secondary" className="font-semibold">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/20">
              {course.image_url ? (
                <Image src={course.image_url} alt={course.title} fill className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center bg-white/10">
                  <GraduationCap className="h-14 w-14 text-white/40" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-wide grid gap-10 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <Reveal>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                  <GraduationCap className="mt-0.5 h-5 w-5 text-secondary" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Classes</p>
                    <p className="mt-0.5 text-sm font-semibold">{course.grades}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                  <MonitorSmartphone className="mt-0.5 h-5 w-5 text-secondary" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Mode</p>
                    <p className="mt-0.5 text-sm font-semibold capitalize">
                      {course.mode === 'hybrid' ? 'Online + Offline' : course.mode}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                  <Calendar className="mt-0.5 h-5 w-5 text-secondary" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Timings</p>
                    <p className="mt-0.5 text-sm font-semibold">{course.timetable || 'Contact for schedule'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                  <IndianRupee className="mt-0.5 h-5 w-5 text-secondary" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Fee</p>
                    <p className="mt-0.5 text-sm font-semibold">{course.fee || 'Contact for details'}</p>
                  </div>
                </div>
                {course.duration && (
                  <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                    <Clock className="mt-0.5 h-5 w-5 text-secondary" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Duration</p>
                      <p className="mt-0.5 text-sm font-semibold">{course.duration}</p>
                    </div>
                  </div>
                )}
                {course.faculty_info && (
                  <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                    <Users className="mt-0.5 h-5 w-5 text-secondary" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Faculty</p>
                      <p className="mt-0.5 text-sm font-semibold">{course.faculty_info}</p>
                    </div>
                  </div>
                )}
              </div>
            </Reveal>

            <Reveal delay={80}>
              <Card>
                <CardContent className="pt-6">
                  <h2 className="flex items-center gap-2 text-xl font-extrabold">
                    <Layers className="h-5 w-5 text-secondary" /> Teaching Methodology
                  </h2>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-muted-foreground">
                    {course.methodology || 'Structured concept classes, regular assessment and personal mentoring.'}
                  </p>
                  {course.syllabus && (
                    <>
                      <h2 className="mt-8 flex items-center gap-2 text-xl font-extrabold">
                        <BookOpen className="h-5 w-5 text-secondary" /> Syllabus Highlights
                      </h2>
                      <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed text-muted-foreground">
                        {course.syllabus}
                      </p>
                    </>
                  )}
                  <h2 className="mt-8 flex items-center gap-2 text-xl font-extrabold">
                    <BookOpen className="h-5 w-5 text-secondary" /> Subjects Covered
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {subjects.map((s: string) => (
                      <Badge key={s} variant="secondary" className="font-semibold">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          </div>

          <div className="lg:col-span-2">
            <Reveal delay={120}>
              <Card className="sticky top-24 shadow-card">
                <CardContent className="pt-6">
                  <h2 className="text-xl font-extrabold">Enquire About This Course</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    Fill the form and our team will call you back.
                  </p>
                  <div className="mt-5">
                    <EnquiryForm sourcePage={`course:${course.slug}`} defaultClass={validDefaultClass} compact />
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
