import type { Metadata } from 'next';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { CourseGrid } from '@/components/site/course-grid';
import { getPublishedCourses } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Classes',
  description:
    'Explore coaching programmes for Class 6-12: foundation courses, board exam preparation, subject-wise coaching and competitive exam readiness.',
  alternates: { canonical: '/classes' },
};

export default async function ClassesPage() {
  const courses = await getPublishedCourses();

  return (
    <PublicShell>
      <section className="bg-primary py-14 lg:py-20">
        <div className="container-wide">
          <SectionHeading
            as="h1"
            light
            align="left"
            eyebrow="Our Classes"
            title="Find the right programme"
            subtitle="Every programme is structured around concepts, practice and measurable progress. Search and filter to find the right fit."
          />
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <CourseGrid courses={courses} />
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
