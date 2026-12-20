'use client';

import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { WordReveal } from '@/components/site/cinematic-motion';
import { cn } from '@/lib/utils';

export function PageHero({
  eyebrow,
  title,
  subtitle,
  imageSrc,
  imageAlt,
  children,
  className,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  imageSrc: string;
  imageAlt: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <section className={cn('relative overflow-hidden bg-slate-950 py-16 lg:py-24', className)}>
      <motion.div
        initial={prefersReduced ? false : { scale: 1.06, opacity: 0.7 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0"
      >
        <Image src={imageSrc} alt={imageAlt} fill priority sizes="100vw" className="object-cover object-center" />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-primary/82 to-slate-950/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />

      <div className="container-wide relative max-w-4xl">
        <p className="inline-flex items-center rounded-full border border-gold/40 bg-white/10 px-3.5 py-1 text-xs font-semibold text-gold backdrop-blur-sm">
          {eyebrow}
        </p>
        <WordReveal
          as="h1"
          text={title}
          className="mt-4 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-white lg:text-5xl"
        />
        {subtitle && (
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 lg:text-lg">
            {subtitle}
          </p>
        )}
        {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}
