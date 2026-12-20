'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Sparkles, Users, GraduationCap, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FinalCtaProps {
  settings?: Record<string, string>;
  className?: string;
  title?: string;
  subtitle?: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  features?: Array<{ icon: React.ReactNode; text: string }>;
}

const DEFAULT_FEATURES = [
  { icon: <Sparkles className="h-5 w-5" />, text: 'Free academic counselling' },
  { icon: <Users className="h-5 w-5" />, text: 'Small batch allocation' },
  { icon: <GraduationCap className="h-5 w-5" />, text: 'Expert faculty guidance' },
  { icon: <Award className="h-5 w-5" />, text: 'Proven track record' },
];

export function FinalCta({
  settings,
  className,
  title = 'Ready to start your journey with Second School Classes?',
  subtitle = 'Join thousands of students who have transformed their academic performance with our structured approach.',
  primaryCta = { label: 'Explore Courses', href: '/classes' },
  secondaryCta = { label: 'Enquire Now', href: '/contact?enquiry=true' },
  features = DEFAULT_FEATURES,
}: FinalCtaProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={cn('relative overflow-hidden bg-gradient-to-br from-primary via-slate-900 to-primary py-16 lg:py-24 text-white', className)}
    >
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-gold/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute top-1/2 left-0 w-72 h-72 rounded-full bg-gold/10 blur-3xl" />
      </div>

      <div className="container-wide relative">
        <div className="mx-auto max-w-3xl text-center">
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-white/10 px-4 py-1.5 text-xs font-bold text-gold"
          >
            <Sparkles className="h-4 w-4" />
            Admissions Open for 2026–27
          </motion.span>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-5 text-balance text-2xl font-extrabold leading-[1.15] tracking-tight text-white lg:text-4xl"
          >
            {title}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-300"
          >
            {subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link href={primaryCta.href}>
              <Button size="lg" variant="gold" className="w-full sm:w-auto">
                {primaryCta.label}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={secondaryCta.href}>
              <Button size="lg" variant="outlineLight" className="w-full sm:w-auto">
                {secondaryCta.label}
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-300"
          >
            {features.map((feature, idx) => (
              <span key={idx} className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-gold">
                  {feature.icon}
                </span>
                {feature.text}
              </span>
            ))}
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}