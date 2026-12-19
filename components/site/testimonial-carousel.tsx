'use client';

import Image from 'next/image';
import { Quote, Star } from 'lucide-react';
import { Splide, SplideSlide } from '@splidejs/react-splide';
import '@splidejs/splide/css';
import { useReducedMotion } from 'framer-motion';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { Testimonial } from '@/lib/types';

interface TestimonialCarouselProps {
  testimonials: Testimonial[];
  label?: string;
  className?: string;
  showRoleTabs?: boolean;
}

export function TestimonialCarousel({
  testimonials,
  label = 'Student and parent testimonials',
  className,
  showRoleTabs = true,
}: TestimonialCarouselProps) {
  const prefersReduced = useReducedMotion();

  if (!testimonials || testimonials.length === 0) return null;

  const studentTestimonials = testimonials.filter((t) => (t.role || 'student') === 'student');
  const parentTestimonials = testimonials.filter((t) => t.role === 'parent');
  const allTestimonials = [...studentTestimonials, ...parentTestimonials];

  const displayTestimonials = allTestimonials.length > 0 ? allTestimonials : testimonials;

  return (
    <div className={cn('ssc-splide', className)}>
      <Splide
        aria-label={label}
        options={{
          type: displayTestimonials.length > 1 ? 'loop' : 'slide',
          perPage: 1,
          perMove: 1,
          gap: '1.5rem',
          autoplay: !prefersReduced && displayTestimonials.length > 1,
          interval: 5000,
          pauseOnHover: true,
          pauseOnFocus: true,
          arrows: displayTestimonials.length > 1,
          pagination: displayTestimonials.length > 1,
          drag: displayTestimonials.length > 1,
          speed: prefersReduced ? 150 : 600,
          keyboard: 'focused',
          breakpoints: {
            768: { perPage: 1, arrows: false },
          },
        }}
      >
        {displayTestimonials.map((t, i) => (
          <SplideSlide key={t.id} className="pb-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex h-full flex-col justify-between rounded-2xl border bg-card p-6 sm:p-8 shadow-sm transition-all duration-300 hover:border-primary/30 hover:shadow-card-hover"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Quote className="h-7 w-7 text-primary/20" />
                  <div className="flex gap-0.5 text-gold" aria-label={`${Math.min(5, Math.max(1, Number((t as any).rating || 5)))} out of 5 stars`}>
                    {Array.from({ length: Math.min(5, Math.max(1, Number((t as any).rating || 5))) }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                </div>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.2 }}
                  className="mt-4 text-[15px] leading-relaxed text-foreground/90"
                >
                  &ldquo;{t.quote}&rdquo;
                </motion.p>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.3 }}
                className="mt-6 flex items-center gap-4 border-t pt-4"
              >
                {t.photo_url ? (
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-muted ring-2 ring-primary/20">
                    <Image src={t.photo_url} alt={t.student_name} fill className="object-cover" />
                  </div>
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-extrabold text-primary">
                    {(t.student_name || 'S').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-foreground">{t.student_name}</p>
                  <p className="truncate text-xs font-semibold text-secondary">
                    {(t as any).role === 'parent' ? `Parent of ${t.class_label}` : `${t.class_label}`}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          </SplideSlide>
        ))}
      </Splide>
    </div>
  );
}