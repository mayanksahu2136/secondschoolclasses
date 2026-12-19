'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, Keyboard, Navigation, Pagination, A11y } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { HeroSlide } from '@/lib/types';

import 'swiper/css';
import 'swiper/css/effect-fade';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const [paused, setPaused] = useState(false);
  const prefersReduced = useReducedMotion();

  if (!slides || slides.length === 0) return null;

  const toggleAutoplay = () => {
    const inst = swiperRef.current;
    if (!inst?.autoplay) return;
    if (paused) {
      inst.autoplay.start();
      setPaused(false);
    } else {
      inst.autoplay.stop();
      setPaused(true);
    }
  };

  return (
    <section aria-label="Second School Classes highlights" className="ssc-hero-swiper relative overflow-hidden bg-slate-950">
      <Swiper
        modules={[Autoplay, EffectFade, Keyboard, Navigation, Pagination, A11y]}
        effect={prefersReduced ? 'slide' : 'fade'}
        fadeEffect={{ crossFade: true }}
        speed={prefersReduced ? 200 : 750}
        loop={slides.length > 1}
        grabCursor={slides.length > 1}
        keyboard={{ enabled: true, onlyInViewport: true }}
        autoplay={
          slides.length > 1 && !prefersReduced
            ? { delay: 6000, disableOnInteraction: false, pauseOnMouseEnter: true }
            : false
        }
        pagination={{ clickable: true }}
        navigation={{
          prevEl: '.ssc-hero-prev',
          nextEl: '.ssc-hero-next',
        }}
        onSwiper={(instance) => {
          swiperRef.current = instance;
        }}
        className="w-full"
      >
        {slides.map((slide, i) => (
          <SwiperSlide key={slide.id}>
            {({ isActive }) => (
              <div className="relative min-h-[460px] w-full sm:min-h-[520px] lg:min-h-[580px]">
                {slide.image_url ? (
                  <Image
                    src={slide.image_url}
                    alt={slide.title}
                    fill
                    priority={i === 0}
                    sizes="100vw"
                    className={`object-cover object-center transition-transform duration-[4500ms] ease-out ${
                      isActive && !prefersReduced ? 'scale-[1.04]' : 'scale-100'
                    }`}
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-primary to-blue-900" />
                )}

                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-primary/82 to-slate-950/35" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.16),transparent_42%)]" />

                <div className="container-wide relative flex min-h-[460px] items-center py-14 sm:min-h-[520px] lg:min-h-[580px] lg:py-20">
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                    animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0.25, y: 10 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="max-w-2xl"
                  >
                    {slide.badge_text && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-3.5 py-1.5 text-xs font-bold tracking-wide text-amber-200 backdrop-blur-sm">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        {slide.badge_text}
                      </span>
                    )}
                    {i === 0 ? (
                      <h1 className="mt-5 text-balance text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
                        {slide.title}
                      </h1>
                    ) : (
                      <h2 className="mt-5 text-balance text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
                        {slide.title}
                      </h2>
                    )}
                    {slide.subtitle && (
                      <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-200 sm:text-lg">
                        {slide.subtitle}
                      </p>
                    )}
                    <div className="mt-7 flex flex-wrap gap-3">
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
                  </motion.div>
                </div>
              </div>
            )}
          </SwiperSlide>
        ))}
      </Swiper>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            className="ssc-hero-prev absolute left-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/45 text-white backdrop-blur-sm transition hover:bg-white hover:text-primary sm:flex lg:left-6"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            className="ssc-hero-next absolute right-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/45 text-white backdrop-blur-sm transition hover:bg-white hover:text-primary sm:flex lg:right-6"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          {!prefersReduced && (
            <button
              type="button"
              onClick={toggleAutoplay}
              aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
              className="absolute bottom-4 right-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-sm transition hover:bg-white hover:text-primary"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          )}
        </>
      )}
    </section>
  );
}
