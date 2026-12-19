import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { PARENT_COOKIE } from '@/lib/http';
import { verifyParentSession } from '@/lib/queries-v3';

export const dynamic = 'force-dynamic';

export default async function ParentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = cookies().get(PARENT_COOKIE)?.value || '';
  if (!token) redirect('/parent/login');
  const parent = await verifyParentSession(token);
  if (!parent) redirect('/parent/login');
  return <>{children}</>;
}
