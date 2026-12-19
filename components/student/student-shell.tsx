'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  FileText,
  FolderOpen,
  BookMarked,
  User,
  LogOut,
  Menu,
  X,
  CalendarClock,
} from 'lucide-react';
import {
  getStudentToken,
  clearStudentToken,
  apiAuthGet,
  apiAuth,
} from '@/components/student/auth-forms';
import { Logo } from '@/components/site/logo';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/student/dashboard/academics', label: 'Timetable, Attendance & Doubts', icon: CalendarClock },
  { href: '/student/dashboard/classes', label: 'My Classes', icon: BookOpen },
  { href: '/student/dashboard/my-tests', label: 'My Tests & Results', icon: ClipboardCheck },
  { href: '/student/dashboard/papers', label: 'PYQ Papers', icon: FolderOpen },
  { href: '/student/dashboard/materials', label: 'Study Material', icon: FileText },
  { href: '/student/dashboard/ebooks', label: 'My Ebooks', icon: BookMarked },
  { href: '/student/dashboard/profile', label: 'My Profile', icon: User },
];

export function StudentShell({
  children,
  initialStudent,
}: {
  children: React.ReactNode;
  initialStudent?: { email: string; name: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [studentInfo, setStudentInfo] = useState<{ email: string; name: string }>(
    initialStudent || { email: '', name: '' }
  );
  const [loading, setLoading] = useState(!initialStudent);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const token = getStudentToken();
    apiAuthGet(token).then((student) => {
      if (!active) return;
      if (!student) {
        clearStudentToken();
        router.replace('/login');
        return;
      }
      setStudentInfo({
        email: student.email || '',
        name: student.full_name || 'Student',
      });
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [router]);

  const signOut = async () => {
    const token = getStudentToken();
    await apiAuth('logout', { token: token || undefined }).catch(() => {});
    clearStudentToken();
    router.replace('/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/50">
        <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
          <GraduationCap className="h-5 w-5 animate-pulse text-primary" /> Loading your portal…
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-primary px-4 py-6 transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <Link href="/" className="px-2" onClick={() => setOpen(false)}>
          <Logo light />
        </Link>
        <nav className="mt-8 flex-1 space-y-1 overflow-y-auto" aria-label="Student portal">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                  active ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
                )}
              >
                <l.icon className="h-4 w-4 shrink-0" />
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 pt-4">
          <p className="truncate px-3 text-xs font-bold text-white">{studentInfo.name}</p>
          <p className="truncate px-3 text-[11px] text-white/60">{studentInfo.email}</p>
          <button
            type="button"
            onClick={signOut}
            className="mt-2 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-white px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted lg:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle student menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <p className="text-sm font-extrabold">Student Portal</p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/test-series" className="hidden text-xs font-semibold text-foreground/70 hover:text-primary sm:inline">
              Test Series
            </Link>
            <Link href="/" className="text-xs font-semibold text-secondary hover:underline">
              Public Website
            </Link>
          </div>
        </header>
        <main className="page-enter flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
