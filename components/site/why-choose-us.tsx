'use client';

import { motion } from 'framer-motion';
import {
  Users,
  BookOpen,
  ClipboardCheck,
  Target,
  Award,
  HeartHandshake,
  Brain,
  BarChart,
  Shield,
  Sparkles,
} from 'lucide-react';
import { SpotlightCard } from '@/components/site/motion-primitives';
import { cn } from '@/lib/utils';

interface FeatureItem {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const DEFAULT_FEATURES: FeatureItem[] = [
  {
    icon: <Users className="h-5 w-5" />,
    title: 'Expert Faculty',
    description: 'Qualified educators who explain every concept patiently and thoroughly, ensuring deep understanding.',
  },
  {
    icon: <BookOpen className="h-5 w-5" />,
    title: 'Concept-Based Learning',
    description: 'Deep fundamentals before rote memorisation so knowledge sticks for life and exams.',
  },
  {
    icon: <ClipboardCheck className="h-5 w-5" />,
    title: 'Regular Assessments',
    description: 'Timed chapter-wise and full-syllabus tests with instant evaluation and detailed analytics.',
  },
  {
    icon: <Target className="h-5 w-5" />,
    title: 'Small Focused Batches',
    description: 'Personal mentoring so every student gets individual doubt resolution and progress tracking.',
  },
  {
    icon: <Award className="h-5 w-5" />,
    title: 'Structured Study Material',
    description: 'Chapter notes, worksheets, ebooks, and solved board exam papers curated by subject experts.',
  },
  {
    icon: <HeartHandshake className="h-5 w-5" />,
    title: 'Dedicated Support Desk',
    description: 'Dedicated teacher interaction online and in-class for every query with guaranteed response time.',
  },
  {
    icon: <Brain className="h-5 w-5" />,
    title: 'Performance Analytics',
    description: 'Real-time attendance, scores, and teacher feedback shared with parents through our portal.',
  },
  {
    icon: <Shield className="h-5 w-5" />,
    title: 'Flexible Learning Modes',
    description: 'Offline classroom, live online, and hybrid batches designed around school hours and needs.',
  },
];

interface WhyChooseUsProps {
  features?: FeatureItem[];
  className?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}

export function WhyChooseUs({
  features = DEFAULT_FEATURES,
  className,
  eyebrow = 'Why choose us',
  title = 'Built around how students actually excel',
  subtitle,
}: WhyChooseUsProps) {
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

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.5, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
            >
              <SpotlightCard className="h-full p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/8 text-primary transition-all duration-300 group-hover:bg-primary group-hover:text-white">
                  {feature.icon}
                </div>
                <h3 className="mt-5 text-[15px] font-extrabold text-foreground">{feature.title}</h3>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted-foreground">{feature.description}</p>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}