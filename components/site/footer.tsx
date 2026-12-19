import Link from 'next/link';
import { Phone, Mail, MapPin, Instagram, Facebook, Youtube } from 'lucide-react';
import { Logo } from '@/components/site/logo';

const QUICK_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Classes & Batches', href: '/classes' },
  { label: 'Test Series', href: '/test-series' },
  { label: 'Admission Application', href: '/register' },
];

const RESOURCES = [
  { label: 'Previous Year Papers', href: '/previous-year-papers' },
  { label: 'Study Material', href: '/study-material' },
  { label: 'Ebooks', href: '/ebooks' },
  { label: 'Student Login', href: '/login' },
  { label: 'Parent Login', href: '/parent/login' },
];

export function Footer({ settings }: { settings: Record<string, string> }) {
  const phone = settings.contact_phone || '+91 90000 00000';
  const email = settings.contact_email || 'info@secondschoolclasses.com';
  const address = settings.contact_address || '';

  return (
    <footer className="bg-slate-950 text-white">
      <div className="container-wide grid grid-cols-2 gap-8 py-12 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <Logo light />
          <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-slate-300/85">
            {settings.footer_about ||
              'Structured academic coaching, expert faculty, online test series, and transparent parent progress tracking for Class 6–12.'}
          </p>
        </div>

        <nav aria-label="Quick links">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Quick Links</h3>
          <ul className="mt-3 space-y-2">
            {QUICK_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-[13.5px] text-slate-200 transition-colors hover:text-amber-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Resources and portals">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Resources &amp; Portals</h3>
          <ul className="mt-3 space-y-2">
            {RESOURCES.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-[13.5px] text-slate-200 transition-colors hover:text-amber-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-2 sm:col-span-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Contact</h3>
          <ul className="mt-3 space-y-2.5 text-[13.5px] text-slate-200">
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <a href={`tel:${phone.replace(/\s/g, '')}`} className="hover:text-white">{phone}</a>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <a href={`mailto:${email}`} className="break-all hover:text-white">{email}</a>
            </li>
            {address && (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span className="line-clamp-2 text-[13px]">{address}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-wide flex flex-col items-center justify-between gap-3 py-4 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Second School Classes. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms &amp; Conditions
            </Link>
            {settings.social_instagram && (
              <a href={settings.social_instagram} aria-label="Instagram" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {settings.social_facebook && (
              <a href={settings.social_facebook} aria-label="Facebook" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {settings.social_youtube && (
              <a href={settings.social_youtube} aria-label="YouTube" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                <Youtube className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
