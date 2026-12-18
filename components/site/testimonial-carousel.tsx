'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Testimonial } from '@/lib/types';
import { cn } from '@/lib/utils';

export function TestimonialCarousel({ testimonials }: { testimonials: Testimonial[] }) {
  const [index, setIndex] = useState(0);
  const count = testimonials.length;

  useEffect(() => {
    if (count < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(id);
  }, [count]);

  if (count === 0) return null;
  const t = testimonials[index];

  return (
    <div className="relative mx-auto mt-8 max-w-3xl">
      <div className="rounded-3xl border bg-card p-6 shadow-card sm:p-10" aria-live="polite">
        <Quote className="h-8 w-8 text-gold" />
        <p className="mt-4 min-h-[84px] text-[15px] leading-relaxed text-foreground sm:text-base">
          {t.quote}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-muted">
            {t.photo_url && (
              <Image src={t.photo_url} alt={t.student_name} fill className="object-cover" />
            )}
          </div>
          <div>
            <p className="text-sm font-extrabold">{t.student_name}</p>
            <p className="text-xs font-semibold text-secondary">{t.class_label}</p>
          </div>
        </div>
      </div>
      {count > 1 && (
        <>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setIndex((index - 1 + count) % count)}
            aria-label="Previous testimonial"
            className="absolute -left-5 top-1/2 hidden -translate-y-1/2 rounded-full bg-white shadow-md sm:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setIndex((index + 1) % count)}
            aria-label="Next testimonial"
            className="absolute -right-5 top-1/2 hidden -translate-y-1/2 rounded-full bg-white shadow-md sm:inline-flex"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
          <div className="mt-5 flex justify-center gap-2">
            {testimonials.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to testimonial ${i + 1}`}
                className={cn(
                  'h-2.5 rounded-full transition-all',
                  i === index ? 'w-7 bg-primary' : 'w-2.5 bg-primary/25 hover:bg-primary/40'
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
