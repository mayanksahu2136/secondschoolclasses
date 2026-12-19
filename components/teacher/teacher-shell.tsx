'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  CheckSquare,
  BookOpen,
  FolderOpen,
  BookMarked,
  ClipboardCheck,
  MessageSquareMore,
  Megaphone,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { Logo } from '@/components/site/logo';
import { clearAdminToken, getAdminToken } from '@/lib/admin-auth';
import { cn } from '@/lib/utils';

const TEACHER_LINKS = [
  { href: '/teacher/dashboard', label: 'Overview', icon: LayoutDashboard, perm: null },
  { href: '/teacher/dashboard/attendance', label: 'Attendance', icon: CheckSquare, perm: 'attendance' },
  { href: '/teacher/dashboard/materials', label: 'Study Materials', icon: BookOpen, perm: 'materials' },
  { href: '/teacher/dashboard/papers', label: 'PYQ Papers', icon: FolderOpen, perm: 'papers' },
  { href: '/teacher/dashboard/ebooks', label: 'Ebooks', icon: BookMarked, perm: 'ebooks' },
  { href: '/teacher/dashboard/tests', label: 'Tests & Questions', icon: ClipboardCheck, perm: 'tests' },
  { href: '/teacher/dashboard/academics', label: 'Doubts & Feedback', icon: MessageSquareMore, perm: 'doubts' },
  { href: '/teacher/dashboard/announcements', label: 'Announcements', icon: Megaphone, perm: 'announcements' },
];

export function TeacherShell({
  children,
  staff,
}: {
  children: React.ReactNode;
  staff: { full_name: string; email: string; role: string; permissions: string[] };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const visibleLinks = TEACHER_LINKS.filter(
    (l) => !l.perm || staff.role === 'superadmin' || staff.permissions.includes(l.perm) || (l.perm === 'doubts' && (staff.permissions.includes('feedback') || staff.permissions.includes('assignments')))
  );

  const signOut = async () => {
    const token = getAdminToken();
    await fetch('/api/admin-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'logout', token: token || undefined }),
    }).catch(() => {});
    clearAdminToken();
    router.replace('/ssc-control-center/login');
    router.refresh();
  };

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-primary px-4 py-6 transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <Link href="/teacher/dashboard" className="px-2" onClick={() => setOpen(false)}>
          <Logo light />
          <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-amber-300">Faculty Console</p>
        </Link>
        <nav className="mt-6 flex-1 space-y-1 overflow-y-auto">
          {visibleLinks.map((l) => {
            const active = l.href === '/teacher/dashboard' ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                  active ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                )}
              >
                <l.icon className="h-4 w-4 shrink-0" />
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 pt-4">
          <p className="truncate px-3 text-xs font-bold text-white">{staff.full_name}</p>
          <p className="truncate px-3 text-[11px] text-white/60">{staff.email}</p>
          <button
            type="button"
            onClick={signOut}
            className="mt-2 flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-white px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted lg:hidden"
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <p className="text-sm font-extrabold text-primary">Teacher Dashboard</p>
          </div>
          <div className="flex items-center gap-3">
            {staff.role === 'superadmin' && (
              <Link href="/ssc-control-center" className="text-xs font-semibold text-muted-foreground hover:text-primary">
                Superadmin Console
              </Link>
            )}
            <Link href="/" className="text-xs font-semibold text-secondary hover:underline">
              Public Site
            </Link>
          </div>
        </header>
        <main className="flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
