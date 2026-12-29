'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  X,
  UserCircle,
  ChevronDown,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { Logo } from '@/components/site/logo';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const STUDY_MATERIAL_LINKS = [
  { label: 'Previous Year Papers', href: '/previous-year-papers', icon: BookOpen },
  { label: 'Ebooks', href: '/ebooks', icon: Sparkles },
];

const BOARDS = [
  { label: 'CBSE', value: 'cbse' },
  { label: 'ICSE', value: 'icse' },
] as const;

const CLASSES = Array.from({ length: 12 }, (_, i) => i + 1);

const SIMPLE_LINKS = [
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [mobileCoursesOpen, setMobileCoursesOpen] = useState(false);
  const [mobileBoardOpen, setMobileBoardOpen] = useState<string | null>(null);
  const [mobileStudyOpen, setMobileStudyOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [studentAuthed, setStudentAuthed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
    setMobileCoursesOpen(false);
    setMobileBoardOpen(null);
    setMobileStudyOpen(false);
  }, [pathname]);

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

  const isCoursesActive = isActive('/classes');
  const isStudyMaterialActive =
    isActive('/study-material') || STUDY_MATERIAL_LINKS.some((r) => isActive(r.href));

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-md transition-shadow duration-200',
        scrolled ? 'border-border shadow-sm' : 'border-transparent'
      )}
    >
      <nav
        className="container-wide flex h-16 items-center justify-between gap-3 lg:h-[72px] lg:gap-4"
        aria-label="Main navigation"
      >
        <Link href="/" aria-label="Second School Classes home" className="shrink-0">
          <Logo />
        </Link>

        {/* Desktop primary links */}
        <div className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          <Link
            href="/"
            className={cn(
              'relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors xl:px-3.5',
              isActive('/')
                ? 'bg-primary/8 text-primary'
                : 'text-foreground hover:bg-muted hover:text-primary'
            )}
          >
            Home
            {isActive('/') && (
              <motion.div
                layoutId="activeIndicator"
                className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary"
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
              />
            )}
          </Link>

          {/* Courses Dropdown -> Boards (CBSE, ICSE) -> Class 1 to 12 */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors xl:px-3.5',
                  isCoursesActive
                    ? 'bg-primary/8 text-primary'
                    : 'text-foreground hover:bg-muted hover:text-primary'
                )}
              >
                Courses
                <ChevronDown className="h-4 w-4" />
                {isCoursesActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary"
                    transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                  />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {BOARDS.map((board) => (
                <DropdownMenuSub key={board.value}>
                  <DropdownMenuSubTrigger className="text-sm font-semibold">
                    {board.label}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                    <DropdownMenuSubContent sideOffset={6} className="w-56 p-1.5">
                      <DropdownMenuItem asChild>
                        <Link
                          href={`/classes?board=${board.value}`}
                          className="w-full text-sm font-semibold text-primary"
                        >
                          All {board.label} Courses
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <div className="grid grid-cols-2 gap-0.5">
                        {CLASSES.map((cls) => (
                          <DropdownMenuItem key={cls} asChild>
                            <Link
                              href={`/classes?board=${board.value}&class=${cls}`}
                              className="w-full justify-start text-sm font-medium"
                            >
                              Class {cls}
                            </Link>
                          </DropdownMenuItem>
                        ))}
                      </div>
                    </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Link
            href="/test-series"
            className={cn(
              'relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors xl:px-3.5',
              isActive('/test-series')
                ? 'bg-primary/8 text-primary'
                : 'text-foreground hover:bg-muted hover:text-primary'
            )}
          >
            Test Series
            {isActive('/test-series') && (
              <motion.div
                layoutId="activeIndicator"
                className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary"
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
              />
            )}
          </Link>

          {/* Study Materials Dropdown -> Previous Year Papers, Ebooks */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors xl:px-3.5',
                  isStudyMaterialActive
                    ? 'bg-primary/8 text-primary'
                    : 'text-foreground hover:bg-muted hover:text-primary'
                )}
              >
                Study Materials
                <ChevronDown className="h-4 w-4" />
                {isStudyMaterialActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary"
                    transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                  />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {STUDY_MATERIAL_LINKS.map((r) => (
                <DropdownMenuItem key={r.href} asChild>
                  <Link href={r.href} className="flex w-full items-center gap-2 text-sm font-semibold">
                    <r.icon className="h-4 w-4 text-secondary" />
                    {r.label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {SIMPLE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors xl:px-3.5',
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
            className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t bg-white lg:hidden"
          >
            <nav className="container-wide flex flex-col gap-1 py-4" aria-label="Mobile navigation">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className={cn(
                  'rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive('/') ? 'bg-primary/8 text-primary' : 'text-foreground hover:bg-muted'
                )}
              >
                Home
              </Link>

              {/* Mobile Courses Accordion -> CBSE / ICSE -> Class 1-12 */}
              <div>
                <button
                  type="button"
                  onClick={() => setMobileCoursesOpen((v) => !v)}
                  aria-expanded={mobileCoursesOpen}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                    isCoursesActive ? 'bg-primary/8 text-primary' : 'text-foreground hover:bg-muted'
                  )}
                >
                  <span>Courses</span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform',
                      mobileCoursesOpen && 'rotate-180'
                    )}
                  />
                </button>
                {mobileCoursesOpen && (
                  <div className="mt-1 space-y-1 rounded-lg bg-muted/40 p-2">
                    {BOARDS.map((board) => {
                      const boardExpanded = mobileBoardOpen === board.value;
                      return (
                        <div key={board.value} className="rounded-md bg-white/80">
                          <button
                            type="button"
                            onClick={() =>
                              setMobileBoardOpen((prev) =>
                                prev === board.value ? null : board.value
                              )
                            }
                            aria-expanded={boardExpanded}
                            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted"
                          >
                            <span>{board.label}</span>
                            <ChevronDown
                              className={cn(
                                'h-4 w-4 transition-transform',
                                boardExpanded && 'rotate-180'
                              )}
                            />
                          </button>
                          {boardExpanded && (
                            <div className="border-t px-2 pb-2 pt-1.5">
                              <Link
                                href={`/classes?board=${board.value}`}
                                onClick={() => setOpen(false)}
                                className="mb-1.5 block rounded-md px-2 py-1.5 text-xs font-bold text-primary hover:bg-muted"
                              >
                                All {board.label} Courses
                              </Link>
                              <div className="grid grid-cols-3 gap-1">
                                {CLASSES.map((cls) => (
                                  <Link
                                    key={cls}
                                    href={`/classes?board=${board.value}&class=${cls}`}
                                    onClick={() => setOpen(false)}
                                    className="rounded-md border bg-white px-2 py-1.5 text-center text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary"
                                  >
                                    Class {cls}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <Link
                href="/test-series"
                onClick={() => setOpen(false)}
                className={cn(
                  'rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive('/test-series')
                    ? 'bg-primary/8 text-primary'
                    : 'text-foreground hover:bg-muted'
                )}
              >
                Test Series
              </Link>

              {/* Mobile Study Materials Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() => setMobileStudyOpen((v) => !v)}
                  aria-expanded={mobileStudyOpen}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                    isStudyMaterialActive
                      ? 'bg-primary/8 text-primary'
                      : 'text-foreground hover:bg-muted'
                  )}
                >
                  <span>Study Materials</span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform',
                      mobileStudyOpen && 'rotate-180'
                    )}
                  />
                </button>
                {mobileStudyOpen && (
                  <div className="mt-1 space-y-1 rounded-lg bg-muted/40 p-2">
                    {STUDY_MATERIAL_LINKS.map((r) => (
                      <Link
                        key={r.href}
                        href={r.href}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-foreground hover:bg-white hover:text-primary"
                      >
                        <r.icon className="h-4 w-4 text-secondary" />
                        {r.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {SIMPLE_LINKS.map((item) => (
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
