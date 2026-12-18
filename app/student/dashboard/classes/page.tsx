import type { Metadata } from 'next';
import { getPublishedCourses } from '@/lib/queries';
import { CourseGrid } from '@/components/site/course-grid';
import { StudentEnrolledClassesList } from '@/components/student/student-portal-widgets';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My Classes' };

export default async function StudentClassesPage() {
  const courses = await getPublishedCourses();

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <div>
        <h1 className="text-2xl font-extrabold">My Enrolled Classes</h1>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">
          Programmes assigned to your student account.
        </p>
        <StudentEnrolledClassesList />
      </div>

      <div>
        <h2 className="text-xl font-extrabold">All Coaching Programmes</h2>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">
          Explore schedules, syllabus and subjects across Second School Classes.
        </p>
        <CourseGrid courses={courses} />
      </div>
    </div>
  );
}
