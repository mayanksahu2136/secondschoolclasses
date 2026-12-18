'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, UserCircle, ChevronDown } from 'lucide-react';
import { Logo } from '@/components/site/logo';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const NAV = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Classes', href: '/classes' },
  { label: 'Previous Year Papers', href: '/previous-year-papers' },
  { label: 'Test Series', href: '/test-series' },
  { label: 'Study Material', href: '/study-material' },
  { label: 'Ebooks', href: '/ebooks' },
  { label: 'Contact Us', href: '/contact' },
];

const COMPACT_MAIN = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Classes', href: '/classes' },
  { label: 'Test Series', href: '/test-series' },
  { label: 'Contact Us', href: '/contact' },
];

const RESOURCE_LINKS = [
  { label: 'Previous Year Papers', href: '/previous-year-papers' },
  { label: 'Study Material', href: '/study-material' },
  { label: 'Ebooks', href: '/ebooks' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [studentAuthed, setStudentAuthed] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? sessionStorage.getItem('ssc_student_token') : null;
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    fetch('/api/auth?check=1', { headers, credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setStudentAuthed(Boolean(json?.authenticated)))
      .catch(() => {});
  }, [pathname]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const isResourceActive = RESOURCE_LINKS.some((r) => isActive(r.href));

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-md transition-shadow',
        scrolled ? 'shadow-[0_1px_12px_rgba(20,43,74,0.08)]' : 'border-border/70'
      )}
    >
      <div className="container-wide flex h-16 items-center justify-between gap-2 lg:h-[70px]">
        <Link href="/" aria-label="Second School Classes home" className="shrink-0">
          <Logo />
        </Link>

        {/* Full 8-item single-row desktop nav at xl (1280px+) */}
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Primary">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors',
                  active
                    ? 'bg-primary/8 text-primary'
                    : 'text-foreground/75 hover:bg-muted hover:text-foreground'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Compact single-row laptop nav at lg (1024px - 1279px) */}
        <nav className="hidden items-center gap-0.5 lg:flex xl:hidden" aria-label="Primary compact">
          {COMPACT_MAIN.slice(0, 3).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors',
                isActive(item.href)
                  ? 'bg-primary/8 text-primary'
                  : 'text-foreground/75 hover:bg-muted hover:text-foreground'
              )}
            >
              {item.label}
            </Link>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors',
                  isResourceActive
                    ? 'bg-primary/8 text-primary'
                    : 'text-foreground/75 hover:bg-muted hover:text-foreground'
                )}
              >
                Resources <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {RESOURCE_LINKS.map((r) => (
                <DropdownMenuItem key={r.href} asChild>
                  <Link href={r.href} className="w-full cursor-pointer font-semibold">
                    {r.label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {COMPACT_MAIN.slice(3).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors',
                isActive(item.href)
                  ? 'bg-primary/8 text-primary'
                  : 'text-foreground/75 hover:bg-muted hover:text-foreground'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link href={studentAuthed ? '/student/dashboard' : '/login'} className="hidden sm:inline-flex">
            <Button variant="ghost" size="sm" className="text-foreground/80">
              <UserCircle className="h-4 w-4" />
              {studentAuthed ? 'Student Portal' : 'Student Login'}
            </Button>
          </Link>
          <Link href="/contact?enquiry=true" className="hidden sm:inline-flex">
            <Button size="sm">Enquire Now</Button>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="border-t bg-white lg:hidden">
          <nav className="container-wide flex flex-col gap-1 py-4" aria-label="Mobile">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'rounded-lg px-3 py-2.5 text-[15px] font-semibold transition-colors',
                  isActive(item.href)
                    ? 'bg-primary/8 text-primary'
                    : 'text-foreground/80 hover:bg-muted'
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t pt-4 sm:flex-row">
              <Link href={studentAuthed ? '/student/dashboard' : '/login'} className="flex-1" onClick={() => setOpen(false)}>
                <Button variant="outline" className="w-full">
                  <UserCircle className="h-4 w-4" />
                  {studentAuthed ? 'Student Portal' : 'Student Login'}
                </Button>
              </Link>
              <Link href="/contact?enquiry=true" className="flex-1" onClick={() => setOpen(false)}>
                <Button className="w-full">Enquire Now</Button>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
