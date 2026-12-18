import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/admin-shell';
import { ADMIN_COOKIE } from '@/lib/http';
import { verifyAdminSession } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  if (!token) {
    redirect('/admin/login');
  }

  const session = await verifyAdminSession(token);
  if (!session) {
    redirect('/admin/login');
  }

  return <AdminShell initialEmail={session.email}>{children}</AdminShell>;
}
