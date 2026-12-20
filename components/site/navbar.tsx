'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, UserCircle, ChevronDown, BookOpen, ClipboardCheck, Sparkles, Users } from 'lucide-react';
import { Logo } from '@/components/site/logo';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const MAIN_NAV = [
  { label: 'Home', href: '/' },
  { label: 'Courses', href: '/classes' },
  { label: 'Test Series', href: '/test-series' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

const RESOURCE_LINKS = [
  { label: 'Previous Year Papers', href: '/previous-year-papers', icon: BookOpen },
  { label: 'Study Material', href: '/study-material', icon: ClipboardCheck },
  { label: 'Ebooks', href: '/ebooks', icon: Sparkles },
  { label: 'Admission Application', href: '/register', icon: Users },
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
        'sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-md transition-shadow duration-200',
        scrolled ? 'border-border shadow-sm' : 'border-transparent'
      )}
    >
      <nav className="container-wide flex h-16 items-center justify-between gap-4 lg:h-[72px]" aria-label="Main navigation">
        <Link href="/" aria-label="Second School Classes home" className="shrink-0">
          <Logo />
        </Link>

        {/* Desktop primary links */}
        <div className="hidden items-center gap-1 lg:flex">
          {MAIN_NAV.slice(0, 3).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors',
                isActive(item.href)
                  ? 'bg-primary/8 text-primary'
                  : 'text-foreground hover:bg-muted hover:text-primary'
              )}
            >
              {item.label}
              {isActive(item.href) && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary"
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                />
              )}
            </Link>
          ))}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors',
                  isResourceActive
                    ? 'bg-primary/8 text-primary'
                    : 'text-foreground hover:bg-muted hover:text-primary'
                )}
              >
                Resources
                <ChevronDown className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
              <div className="px-2 py-1.5 text-xs font-bold text-muted-foreground">
                Learning Resources
              </div>
              <DropdownMenuSeparator />
              {RESOURCE_LINKS.map((r) => (
                <DropdownMenuItem key={r.href} asChild>
                  <Link href={r.href} className="flex w-full items-center gap-2 text-sm font-semibold">
                    <r.icon className="h-4 w-4 text-secondary" />
                    {r.label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {MAIN_NAV.slice(3).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors',
                isActive(item.href)
                  ? 'bg-primary/8 text-primary'
                  : 'text-foreground hover:bg-muted hover:text-primary'
              )}
            >
              {item.label}
              {isActive(item.href) && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary"
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                />
              )}
            </Link>
          ))}
        </div>

        {/* Right actions: SINGLE Login button -> Student / Parent selector */}
        <div className="flex shrink-0 items-center gap-2">
          <Link href={studentAuthed ? '/student/dashboard' : '/login'} className="hidden sm:inline-flex">
            <Button variant="outline" size="sm">
              <UserCircle className="h-4 w-4" />
              {studentAuthed ? 'Dashboard' : 'Login'}
            </Button>
          </Link>

          <Link href="/contact?enquiry=true" className="hidden sm:inline-flex">
            <Button size="sm">Enquire Now</Button>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-controls="mobile-menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t bg-white lg:hidden"
          >
            <nav className="container-wide flex flex-col gap-1 py-4" aria-label="Mobile navigation">
              {MAIN_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive(item.href)
                      ? 'bg-primary/8 text-primary'
                      : 'text-foreground hover:bg-muted'
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-1 border-t pt-2">
                {RESOURCE_LINKS.map((r) => (
                  <Link
                    key={r.href}
                    href={r.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-primary"
                  >
                    <r.icon className="h-4 w-4 text-secondary" />
                    {r.label}
                  </Link>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3">
                <Link href={studentAuthed ? '/student/dashboard' : '/login'} onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full">
                    <UserCircle className="h-4 w-4" />
                    {studentAuthed ? 'Dashboard' : 'Login'}
                  </Button>
                </Link>
                <Link href="/contact?enquiry=true" onClick={() => setOpen(false)}>
                  <Button className="w-full">Enquire Now</Button>
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
