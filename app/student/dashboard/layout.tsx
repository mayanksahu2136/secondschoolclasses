import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { StudentShell } from '@/components/student/student-shell';
import { STUDENT_COOKIE } from '@/lib/http';
import { verifyStudentSession } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = cookies().get(STUDENT_COOKIE)?.value;
  if (!token) {
    redirect('/login');
  }

  const student = await verifyStudentSession(token);
  if (!student) {
    redirect('/login');
  }

  return (
    <StudentShell
      initialStudent={{
        email: student.email || '',
        name: student.full_name || 'Student',
      }}
    >
      {children}
    </StudentShell>
  );
}
