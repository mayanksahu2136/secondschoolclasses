'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { Splide, SplideSlide } from '@splidejs/react-splide';
import '@splidejs/splide/css';
import { useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, GraduationCap, Award, BookOpen, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Faculty } from '@/lib/types';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface FacultyShowcaseProps {
  faculty: Faculty[];
  label?: string;
  className?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  maxItems?: number;
}

export function FacultyShowcase({
  faculty,
  label = 'Faculty members',
  className,
  eyebrow = 'Our faculty',
  title = 'Dedicated mentors who care',
  subtitle = 'Experienced subject specialists committed to clarity, discipline, and student growth.',
  maxItems = 8,
}: FacultyShowcaseProps) {
  const prefersReduced = useReducedMotion();
  const displayFaculty = faculty.slice(0, maxItems);

  if (!faculty || faculty.length === 0) return null;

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

        <Splide
          aria-label={label}
          options={{
            type: displayFaculty.length > 4 ? 'loop' : 'slide',
            perPage: 4,
            perMove: 1,
            gap: '1.25rem',
            autoplay: !prefersReduced && displayFaculty.length > 1,
            interval: 5000,
            pauseOnHover: true,
            pauseOnFocus: true,
            arrows: displayFaculty.length > 1,
            pagination: displayFaculty.length > 1,
            drag: displayFaculty.length > 1,
            speed: prefersReduced ? 150 : 600,
            keyboard: 'focused',
            breakpoints: {
              1024: { perPage: 2 },
              640: { perPage: 1, gap: '1rem', arrows: false },
            },
          }}
        >
          {displayFaculty.map((f, index) => (
            <SplideSlide key={f.id} className="pb-2">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="group h-full"
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
                  {f.photo_url ? (
                    <Image
                      src={f.photo_url}
                      alt={f.name}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10">
                      <GraduationCap className="h-12 w-12 text-primary/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <Link href={`/faculty/${f.id}`}>
                      <Button variant="outlineLight" size="sm" className="w-full">
                        View Profile
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
                <div className="mt-4 text-center">
                  <h3 className="text-[15px] font-extrabold text-foreground">{f.name}</h3>
                  <p className="mt-1 text-xs font-bold text-secondary">
                    {[f.designation, f.subject].filter(Boolean).join(' · ')}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {[f.qualification, f.experience].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </motion.div>
            </SplideSlide>
          ))}
        </Splide>

        {/* View All Faculty CTA */}
        {faculty.length > maxItems && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-10 text-center"
          >
            <Link href="/faculty">
              <Button variant="outline" size="lg" className="gap-2">
                View All Faculty
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  );
}