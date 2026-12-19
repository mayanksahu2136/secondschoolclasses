'use client';

import { motion } from 'framer-motion';
import {
  BookOpen,
  Pencil,
  ClipboardCheck,
  BarChart,
  Target,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StepItem {
  step: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const DEFAULT_STEPS: StepItem[] = [
  {
    step: '01',
    title: 'Choose Your Course',
    description: 'Browse our structured programmes for Class 6–12 and find the perfect fit for your academic goals.',
    icon: <BookOpen className="h-5 w-5" />,
  },
  {
    step: '02',
    title: 'Enrol & Get Started',
    description: 'Complete the admission process and gain instant access to timetables, study materials, and your batch.',
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    step: '03',
    title: 'Learn with Experts',
    description: 'Attend interactive classes with concept-first teaching, real-world examples, and personal attention.',
    icon: <Pencil className="h-5 w-5" />,
  },
  {
    step: '04',
    title: 'Practice & Test',
    description: 'Daily practice sheets, weekly mock tests, and previous-year paper walkthroughs build exam readiness.',
    icon: <ClipboardCheck className="h-5 w-5" />,
  },
  {
    step: '05',
    title: 'Track & Improve',
    description: 'Detailed performance analytics, parent-teacher feedback, and targeted revision sprints ensure mastery.',
    icon: <BarChart className="h-5 w-5" />,
  },
];

interface LearningProcessProps {
  steps?: StepItem[];
  className?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}

export function LearningProcess({
  steps = DEFAULT_STEPS,
  className,
  eyebrow = 'Our learning journey',
  title = 'A proven 5-step path to academic excellence',
  subtitle = 'Consistent structure helps every student build confidence and achieve measurable progress.',
}: LearningProcessProps) {
  return (
    <section className={cn('bg-muted/40 py-16 lg:py-24', className)}>
      <div className="container-wide">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center mb-12 lg:mb-16"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-extrabold uppercase tracking-wider text-secondary bg-secondary/10">
            <Sparkles className="h-3.5 w-3.5" />
            {eyebrow}
          </span>
          <h2 className="mt-4 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-4 text-[15px] sm:text-lg leading-relaxed text-muted-foreground max-w-xl mx-auto">
              {subtitle}
            </p>
          )}
        </motion.div>

        {/* Progress line connecting steps */}
        <div className="relative hidden lg:block">
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: '100%' }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-10 left-10 right-10 h-0.5 bg-gradient-to-r from-primary via-secondary to-gold"
          />
        </div>

        <div className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.6, delay: 0.2 + index * 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              {/* Step number / progress indicator */}
              <div className="relative z-10 flex items-center justify-center">
                <div className="relative flex h-20 w-20 items-center justify-center">
                  {/* Pulse ring */}
                  <motion.div
                    animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0, 0.4] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full border-2 border-primary/30"
                  />
                  <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-white border-4 border-primary shadow-lg">
                    <span className="text-sm font-extrabold text-primary">{step.step}</span>
                  </div>
                </div>
              </div>

              {/* Card content */}
              <div className="mt-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/8 text-primary">
                  {step.icon}
                </div>
                <h3 className="mt-4 text-[15px] font-extrabold text-foreground">{step.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{step.description}</p>
              </div>

              {/* Connecting line for mobile */}
              {index < steps.length - 1 && (
                <div className="lg:hidden absolute top-10 bottom-[-8px] left-1/2 h-full w-0.5 -translate-x-1/2 bg-gradient-to-b from-primary to-secondary" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}