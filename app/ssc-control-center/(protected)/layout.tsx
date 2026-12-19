import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/admin-shell';
import { ADMIN_COOKIE } from '@/lib/http';
import { verifyAdminSession } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function ControlCenterProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = cookies().get(ADMIN_COOKIE)?.value || '';
  if (!token) {
    redirect('/ssc-control-center/login');
  }
  const session = await verifyAdminSession(token);
  if (!session) {
    redirect('/ssc-control-center/login');
  }
  if (session.role !== 'superadmin') {
    redirect('/teacher/dashboard');
  }
  return <AdminShell initialEmail={session.email}>{children}</AdminShell>;
}
