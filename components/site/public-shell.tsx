'use client';

import { Navbar } from '@/components/site/navbar';
import { Footer } from '@/components/site/footer';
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
        <p className={light ? 'text-[13px] font-bold tracking-wide text-gold' : 'text-[13px] font-bold tracking-wide text-secondary'}>
          {eyebrow}
        </p>
      )}
      <Heading
        className={
          light
            ? 'mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-[2.1rem]'
            : 'mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-[2.1rem]'
        }
      >
        {title}
      </Heading>
      {subtitle && (
        <p className={light ? 'mt-3 text-[15px] leading-relaxed text-white/75' : 'mt-3 text-[15px] leading-relaxed text-muted-foreground'}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
