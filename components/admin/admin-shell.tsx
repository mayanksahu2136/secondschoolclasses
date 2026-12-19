'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  GraduationCap,
  BookOpen,
  Users,
  UserCheck,
  FileText,
  ClipboardCheck,
  HelpCircle,
  FolderOpen,
  BookMarked,
  Megaphone,
  Quote,
  Award,
  Settings,
  History,
  LogOut,
  Menu,
  X,
  Loader2,
  Images,
  CalendarClock,
  CheckSquare,
  IndianRupee,
  UserCog,
  MessageSquareMore,
  BarChart3,
  HeartHandshake,
} from 'lucide-react';
import { Logo } from '@/components/site/logo';
import { clearAdminToken, getAdminToken } from '@/lib/admin-auth';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/ssc-control-center', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/ssc-control-center/hero-slides', label: 'Hero Slider', icon: Images },
  { href: '/ssc-control-center/enquiries', label: 'Enquiries & Admissions', icon: FileText },
  { href: '/ssc-control-center/students', label: 'Students', icon: UserCheck },
  { href: '/ssc-control-center/parents', label: 'Parents', icon: HeartHandshake },
  { href: '/ssc-control-center/staff', label: 'Teachers & Staff', icon: UserCog },
  { href: '/ssc-control-center/courses', label: 'Classes / Courses', icon: GraduationCap },
  { href: '/ssc-control-center/batches', label: 'Batches & Timetable', icon: CalendarClock },
  { href: '/ssc-control-center/attendance', label: 'Attendance', icon: CheckSquare },
  { href: '/ssc-control-center/fees', label: 'Fees & Payments', icon: IndianRupee },
  { href: '/ssc-control-center/academics', label: 'Assignments & Doubts', icon: MessageSquareMore },
  { href: '/ssc-control-center/faculty', label: 'Faculty Showcase', icon: Users },
  { href: '/ssc-control-center/question-papers', label: 'PYQ Papers', icon: FolderOpen },
  { href: '/ssc-control-center/tests', label: 'Tests & Series', icon: ClipboardCheck },
  { href: '/ssc-control-center/study-materials', label: 'Study Material', icon: BookOpen },
  { href: '/ssc-control-center/ebooks', label: 'Ebooks', icon: BookMarked },
  { href: '/ssc-control-center/achievements', label: 'Results & Toppers', icon: Award },
  { href: '/ssc-control-center/testimonials', label: 'Testimonials', icon: Quote },
  { href: '/ssc-control-center/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/ssc-control-center/faqs', label: 'FAQs', icon: HelpCircle },
  { href: '/ssc-control-center/reports', label: 'Reports & Backup', icon: BarChart3 },
  { href: '/ssc-control-center/audit-logs', label: 'Audit Logs', icon: History },
  { href: '/ssc-control-center/settings', label: 'Site CMS & Settings', icon: Settings },
];

export function AdminShell({
  children,
  initialEmail,
}: {
  children: React.ReactNode;
  initialEmail?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname === '/ssc-control-center/login';

  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(!initialEmail && !isLoginPage);
  const [adminEmail, setAdminEmail] = useState(initialEmail || '');

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      return;
    }

    let active = true;
    const token = getAdminToken();

    fetch('/api/admin-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        action: 'verify',
        silent: Boolean(initialEmail),
        token: token || undefined,
      }),
    })
      .then(async (res) => {
        if (!active) return;
        const json = await res.json().catch(() => ({}));
        if (!res.ok || (json?.authenticated === false)) {
          clearAdminToken();
          router.replace('/ssc-control-center/login');
          return;
        }
        if (json?.role && json.role !== 'superadmin') {
          router.replace('/teacher/dashboard');
          return;
        }
        if (json?.email) setAdminEmail(json.email);
        setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        router.replace('/ssc-control-center/login');
      });

    return () => {
      active = false;
    };
  }, [initialEmail, isLoginPage, pathname, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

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

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/50">
        <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" /> Verifying superadmin session…
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-950 px-3 py-5 transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <Link href="/ssc-control-center" className="px-2" onClick={() => setOpen(false)}>
          <Logo light />
          <p className="mt-1 px-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-400">
            Superadmin Control Center
          </p>
        </Link>
        <nav className="mt-5 flex-1 space-y-0.5 overflow-y-auto pr-1" aria-label="Control Center">
          {NAV.map((l) => {
            const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors',
                  active ? 'bg-amber-400/20 text-amber-300' : 'text-slate-300/80 hover:bg-white/10 hover:text-white'
                )}
              >
                <l.icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{l.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-2 border-t border-white/10 pt-3">
          {adminEmail && (
            <p className="truncate px-3 pb-2 text-xs text-slate-400">{adminEmail}</p>
          )}
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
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
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <p className="text-sm font-extrabold text-primary">SSC Control Center</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/teacher/dashboard" className="hidden text-xs font-semibold text-muted-foreground hover:text-primary sm:inline">
              Teacher View
            </Link>
            <Link href="/" className="text-xs font-semibold text-secondary hover:underline">
              Public Site
            </Link>
          </div>
        </header>
        <main className="page-enter flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
