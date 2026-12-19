'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, UserCircle, Users, ChevronDown, BookOpen, ClipboardCheck, Sparkles } from 'lucide-react';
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
  { label: 'Home', href: '/', icon: null },
  { label: 'Courses', href: '/classes', icon: BookOpen },
  { label: 'Test Series', href: '/test-series', icon: ClipboardCheck },
  { label: 'Faculty', href: '/faculty', icon: Sparkles },
  { label: 'About', href: '/about', icon: null },
  { label: 'Contact', href: '/contact', icon: null },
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
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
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
        'sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-xl transition-all duration-300',
        scrolled
          ? 'shadow-[0_4px_24px_rgba(15,23,42,0.08)] border-border'
          : 'border-transparent'
      )}
    >
      <nav className="container-wide flex h-16 items-center justify-between gap-4 lg:h-[76px]" aria-label="Main navigation">
        <Link href="/" aria-label="Second School Classes home" className="shrink-0">
          <Logo />
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-1 lg:flex lg:gap-2" role="navigation" aria-label="Primary">
          {MAIN_NAV.slice(0, 3).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition-all duration-200',
                isActive(item.href)
                  ? 'text-primary bg-primary/8'
                  : 'text-foreground/70 hover:text-foreground hover:bg-muted'
              )}
            >
              {item.icon && <item.icon className="h-4 w-4" />}
              {item.label}
              {isActive(item.href) && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
            </Link>
          ))}

          {/* Resources Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'inline-flex items-center gap-1 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition-all duration-200',
                  isResourceActive
                    ? 'text-primary bg-primary/8'
                    : 'text-foreground/70 hover:text-foreground hover:bg-muted'
                )}
                onMouseEnter={() => setDropdownOpen('resources')}
                onMouseLeave={() => setDropdownOpen(null)}
              >
                Resources
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform duration-200',
                    dropdownOpen === 'resources' && 'rotate-180'
                  )}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60 animate-in scale-in">
              <div className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Learning Resources
              </div>
              <DropdownMenuSeparator />
              {RESOURCE_LINKS.map((r) => (
                <DropdownMenuItem key={r.href} asChild className="flex items-center gap-2 px-3 py-2">
                  <Link
                    href={r.href}
                    className="flex w-full items-center gap-2 text-sm font-semibold text-foreground/80 hover:text-primary"
                  >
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
                'relative flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition-all duration-200',
                isActive(item.href)
                  ? 'text-primary bg-primary/8'
                  : 'text-foreground/70 hover:text-foreground hover:bg-muted'
              )}
            >
              {item.icon && <item.icon className="h-4 w-4" />}
              {item.label}
              {isActive(item.href) && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
            </Link>
          ))}
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Student Login / Portal */}
          <Link
            href={studentAuthed ? '/student/dashboard' : '/login'}
            className="hidden md:inline-flex"
          >
            <Button variant="ghost" size="sm" className="gap-2 text-foreground/80 hover:text-foreground">
              <UserCircle className="h-4 w-4" />
              <span className="font-semibold">{studentAuthed ? 'Student Portal' : 'Student Login'}</span>
            </Button>
          </Link>

          {/* Parent Login */}
          <Link href="/parent/login" className="hidden sm:inline-flex">
            <Button variant="outline" size="sm" className="gap-2">
              <Users className="h-4 w-4" />
              <span className="font-semibold">Parent Login</span>
            </Button>
          </Link>

          {/* Enquire Now CTA */}
          <Link href="/contact?enquiry=true" className="hidden sm:inline-flex">
            <Button size="sm" className="gap-2 font-bold">
              <Sparkles className="h-4 w-4" />
              Enquire Now
            </Button>
          </Link>

          {/* Mobile Menu Button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-controls="mobile-menu"
          >
            <AnimatePresence mode="wait">
              {open ? (
                <motion.div
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <X className="h-5 w-5" />
                </motion.div>
              ) : (
                <motion.div
                  key="open"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Menu className="h-5 w-5" />
                </motion.div>
              )}
            </AnimatePresence>
          </Button>
        </div>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="border-t bg-white lg:hidden overflow-hidden"
          >
            <nav className="container-wide flex flex-col gap-1 py-6" aria-label="Mobile navigation">
              {MAIN_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold transition-colors',
                    isActive(item.href)
                      ? 'bg-primary/8 text-primary'
                      : 'text-foreground/80 hover:bg-muted'
                  )}
                >
                  {item.icon && <item.icon className="h-5 w-5 shrink-0" />}
                  {item.label}
                </Link>
              ))}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      'w-full flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold transition-colors',
                      isResourceActive
                        ? 'bg-primary/8 text-primary'
                        : 'text-foreground/80 hover:bg-muted'
                    )}
                    onClick={() => setDropdownOpen('resources')}
                  >
                    <span>
                      <Sparkles className="h-5 w-5 inline-block mr-2" />
                      Resources
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 transition-transform duration-200',
                        dropdownOpen === 'resources' && 'rotate-180'
                      )}
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-full animate-in scale-in">
                  {RESOURCE_LINKS.map((r) => (
                    <DropdownMenuItem key={r.href} asChild className="p-0">
                      <Link
                        href={r.href}
                        onClick={() => setOpen(false)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-foreground/80 hover:text-primary hover:bg-muted"
                      >
                        <r.icon className="h-5 w-5 text-secondary" />
                        {r.label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <div className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-3">
                <Link href={studentAuthed ? '/student/dashboard' : '/login'} onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full gap-2">
                    <UserCircle className="h-4 w-4" />
                    {studentAuthed ? 'Student Portal' : 'Student Login'}
                  </Button>
                </Link>
                <Link href="/parent/login" onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full gap-2">
                    <Users className="h-4 w-4" />
                    Parent Login
                  </Button>
                </Link>
                <Link href="/contact?enquiry=true" onClick={() => setOpen(false)}>
                  <Button className="w-full gap-2 font-bold">
                    <Sparkles className="h-4 w-4" />
                    Enquire Now
                  </Button>
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop */}
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/30 backdrop-blur-sm lg:hidden z-40"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}
    </header>
  );
}