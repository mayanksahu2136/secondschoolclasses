import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { TeacherShell } from '@/components/teacher/teacher-shell';
import { ADMIN_COOKIE } from '@/lib/http';
import { verifyAdminSession } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function TeacherDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = cookies().get(ADMIN_COOKIE)?.value || '';
  if (!token) redirect('/ssc-control-center/login');
  const session = await verifyAdminSession(token);
  if (!session) redirect('/ssc-control-center/login');
  return (
    <TeacherShell
      staff={{
        full_name: session.full_name,
        email: session.email,
        role: session.role,
        permissions: Array.isArray(session.permissions) ? session.permissions : [],
      }}
    >
      {children}
    </TeacherShell>
  );
}
