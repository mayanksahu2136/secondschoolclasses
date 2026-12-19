'use client';

import Image from 'next/image';
import { Quote, Star } from 'lucide-react';
import { SplideCarousel } from '@/components/site/splide-carousel';
import type { Testimonial } from '@/lib/types';

export function TestimonialCarousel({ testimonials }: { testimonials: Testimonial[] }) {
  if (!testimonials || testimonials.length === 0) return null;

  return (
    <SplideCarousel
      perPage={Math.min(3, testimonials.length)}
      label="Student and parent testimonials"
      className="mt-8"
    >
      {testimonials.map((t) => {
        const rating = Math.min(5, Math.max(1, Number((t as any).rating || 5)));
        return (
          <div
            key={t.id}
            className="flex h-full flex-col justify-between rounded-2xl border bg-card p-6 shadow-sm transition hover:border-secondary/40 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Quote className="h-6 w-6 text-amber-400" />
                <div className="flex gap-0.5 text-amber-400" aria-label={`${rating} out of 5 stars`}>
                  {Array.from({ length: rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
              </div>
              <p className="mt-3 text-[14px] leading-relaxed text-foreground/90">
                &ldquo;{t.quote}&rdquo;
              </p>
            </div>
            <div className="mt-5 flex items-center gap-3 border-t pt-4">
              {t.photo_url ? (
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
                  <Image src={t.photo_url} alt={t.student_name} fill className="object-cover" />
                </div>
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-extrabold text-primary">
                  {(t.student_name || 'S').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">{t.student_name}</p>
                <p className="truncate text-xs font-semibold text-secondary">
                  {(t as any).role === 'parent' ? `Parent · ${t.class_label}` : t.class_label}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </SplideCarousel>
  );
}
