'use client';

import { motion } from 'framer-motion';
import { Users, GraduationCap, BookOpen, Award, Sparkles } from 'lucide-react';
import { AnimatedCounter } from '@/components/site/animated-counter';
import { cn } from '@/lib/utils';

interface StatItem {
  label: string;
  value: number;
  suffix?: string;
  icon: React.ReactNode;
  prefix?: string;
}

const DEFAULT_STATS: StatItem[] = [
  { label: 'Students Enrolled', value: 2500, suffix: '+', icon: <Users className="h-5 w-5" /> },
  { label: 'Expert Faculty', value: 25, suffix: '+', icon: <GraduationCap className="h-5 w-5" /> },
  { label: 'Courses Available', value: 15, suffix: '+', icon: <BookOpen className="h-5 w-5" /> },
  { label: 'Years of Excellence', value: 8, suffix: '+', icon: <Award className="h-5 w-5" /> },
];

interface TrustStatsProps {
  stats?: StatItem[];
  className?: string;
  note?: string;
}

export function TrustStats({ stats = DEFAULT_STATS, className, note }: TrustStatsProps) {
  return (
    <section className={cn('relative z-20 border-b bg-card shadow-sm', className)}>
      <div className="container-wide py-10 lg:py-14">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="text-center"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/8 text-primary">
                {stat.icon}
              </div>
              <div className="mt-4 flex items-baseline justify-center gap-1">
                {stat.prefix && (
                  <span className="text-2xl font-extrabold text-foreground">{stat.prefix}</span>
                )}
                <AnimatedCounter
                  value={stat.value}
                  suffix={stat.suffix}
                  className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground tabular-nums"
                />
              </div>
              <p className="mt-2 text-[13px] font-semibold text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>
        {note && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4, delay: 0.5 }}
            className="mt-6 text-center text-xs text-muted-foreground"
          >
            {note}
          </motion.p>
        )}
      </div>
    </section>
  );
}