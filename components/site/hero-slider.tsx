'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { HeroSlide } from '@/lib/types';

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = slides.length;

  const goTo = useCallback(
    (next: number) => {
      if (count <= 0) return;
      setIndex(((next % count) + count) % count);
    },
    [count]
  );

  useEffect(() => {
    if (paused || count <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 6000);
    return () => window.clearInterval(id);
  }, [paused, count]);

  if (count === 0) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 48) {
      goTo(diff > 0 ? index + 1 : index - 1);
    }
    touchStartX.current = null;
  };

  return (
    <section
      aria-label="Featured highlights"
      className="relative overflow-hidden bg-slate-950"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative min-h-[480px] sm:min-h-[540px] lg:min-h-[600px]">
        {slides.map((slide, i) => {
          const active = i === index;
          return (
            <div
              key={slide.id}
              aria-hidden={!active}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                active ? 'z-10 opacity-100 scale-100' : 'pointer-events-none z-0 opacity-0 scale-[1.02]'
              }`}
            >
              {slide.image_url ? (
                <Image
                  src={slide.image_url}
                  alt={slide.title}
                  fill
                  priority={i === 0}
                  className="object-cover object-center"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-primary to-blue-900" />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-primary/85 to-slate-950/40" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.18),transparent_42%)]" />

              <div className="container-wide relative flex h-full min-h-[480px] items-center py-14 sm:min-h-[540px] lg:min-h-[600px] lg:py-20">
                <div className="max-w-2xl">
                  {slide.badge_text && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-3.5 py-1.5 text-xs font-bold tracking-wide text-amber-200 backdrop-blur-sm">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      {slide.badge_text}
                    </span>
                  )}
                  {i === 0 ? (
                    <h1 className="mt-5 text-balance text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
                      {slide.title}
                    </h1>
                  ) : (
                    <h2 className="mt-5 text-balance text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
                      {slide.title}
                    </h2>
                  )}
                  {slide.subtitle && (
                    <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
                      {slide.subtitle}
                    </p>
                  )}
                  <div className="mt-8 flex flex-wrap gap-3">
                    {slide.cta_primary_label && slide.cta_primary_href && (
                      <Link href={slide.cta_primary_href}>
                        <Button size="lg" variant="gold" className="shadow-lg shadow-amber-500/20">
                          {slide.cta_primary_label}
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    )}
                    {slide.cta_secondary_label && slide.cta_secondary_href && (
                      <Link href={slide.cta_secondary_href}>
                        <Button size="lg" variant="outlineLight">
                          {slide.cta_secondary_label}
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/45 text-white backdrop-blur-sm transition hover:bg-white hover:text-primary sm:flex lg:left-6"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/45 text-white backdrop-blur-sm transition hover:bg-white hover:text-primary sm:flex lg:right-6"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === index}
                  className={`h-2.5 rounded-full transition-all ${
                    i === index ? 'w-8 bg-amber-400' : 'w-2.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
