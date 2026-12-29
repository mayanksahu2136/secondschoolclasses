'use client';

import { Navbar } from '@/components/site/navbar';
import { Footer } from '@/components/site/footer';
import { FloatingContact } from '@/components/site/floating-contact';
import { useSiteSettings, useScrollReveal } from '@/lib/hooks';

export function PublicShell({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings?: Record<string, string>;
}) {
  const fetchedSettings = useSiteSettings();
  const settings = Object.keys(fetchedSettings).length > 0 ? fetchedSettings : initialSettings || {};
  const revealRef = useScrollReveal();

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <Navbar />
      <main ref={revealRef} className="page-enter flex-1">
        {children}
      </main>
      <Footer settings={settings} />
      <FloatingContact settings={settings} />
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  light = false,
  as: Heading = 'h2',
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'left';
  light?: boolean;
  as?: 'h1' | 'h2';
}) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      {eyebrow && (
        <p className={light ? 'text-xs font-bold text-gold' : 'text-xs font-bold text-secondary'}>
          {eyebrow}
        </p>
      )}
      <Heading
        className={
          light
            ? 'mt-2 font-display text-2xl font-semibold tracking-tight text-white lg:text-4xl'
            : 'mt-2 font-display text-2xl font-semibold tracking-tight text-foreground lg:text-4xl'
        }
      >
        {title}
      </Heading>
      {subtitle && (
        <p className={light ? 'mt-3 text-base leading-relaxed text-slate-300' : 'mt-3 text-base leading-relaxed text-muted-foreground'}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
