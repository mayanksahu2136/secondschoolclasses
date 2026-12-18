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
} from 'lucide-react';
import { Logo } from '@/components/site/logo';
import { clearAdminToken, getAdminToken } from '@/lib/admin-auth';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/enquiries', label: 'Enquiries', icon: FileText },
  { href: '/admin/students', label: 'Students', icon: UserCheck },
  { href: '/admin/courses', label: 'Classes', icon: GraduationCap },
  { href: '/admin/faculty', label: 'Faculty', icon: Users },
  { href: '/admin/question-papers', label: 'PYQ Papers', icon: FolderOpen },
  { href: '/admin/tests', label: 'Tests & Series', icon: ClipboardCheck },
  { href: '/admin/study-materials', label: 'Study Material', icon: BookOpen },
  { href: '/admin/ebooks', label: 'Ebooks', icon: BookMarked },
  { href: '/admin/achievements', label: 'Achievements', icon: Award },
  { href: '/admin/testimonials', label: 'Testimonials', icon: Quote },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/admin/faqs', label: 'FAQs', icon: HelpCircle },
  { href: '/admin/audit-logs', label: 'Audit Logs', icon: History },
  { href: '/admin/settings', label: 'Site Content & Settings', icon: Settings },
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
  const isLoginPage = pathname === '/admin/login';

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
        if (!res.ok) {
          clearAdminToken();
          router.replace('/admin/login');
          return;
        }
        const json = await res.json().catch(() => ({}));
        if (json?.email) setAdminEmail(json.email);
        setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        router.replace('/admin/login');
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
    router.replace('/admin/login');
    router.refresh();
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/50">
        <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" /> Verifying admin session…
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-primary px-4 py-6 transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <Link href="/admin" className="px-2" onClick={() => setOpen(false)}>
          <Logo light />
        </Link>
        <nav className="mt-6 flex-1 space-y-0.5 overflow-y-auto" aria-label="Admin">
          {NAV.map((l) => {
            const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-semibold transition-colors',
                  active ? 'bg-white/15 text-white' : 'text-white/65 hover:bg-white/10 hover:text-white'
                )}
              >
                <l.icon className="h-4 w-4 shrink-0" />
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 pt-3">
          {adminEmail && (
            <p className="truncate px-3 pb-2 text-xs text-white/60">{adminEmail}</p>
          )}
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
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
              aria-label="Toggle admin menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <p className="text-sm font-extrabold">Admin Dashboard</p>
          </div>
          <Link href="/" className="text-xs font-semibold text-secondary hover:underline">
            View website
          </Link>
        </header>
        <main className="page-enter flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
