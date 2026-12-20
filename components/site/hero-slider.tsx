'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, Keyboard, Navigation, Pagination, A11y } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  GraduationCap,
  Users,
  Award,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { HeroSlide } from '@/lib/types';
import { cn } from '@/lib/utils';

import 'swiper/css';
import 'swiper/css/effect-fade';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

interface HeroSlideData extends HeroSlide {
  stats?: Array<{ label: string; value: string; icon: React.ReactNode }>;
}

const DEFAULT_STATS = [
  { label: 'Students Enrolled', value: '2,500+', icon: <Users className="h-5 w-5" /> },
  { label: 'Expert Faculty', value: '25+', icon: <GraduationCap className="h-5 w-5" /> },
  { label: 'Courses Available', value: '15+', icon: <BookOpen className="h-5 w-5" /> },
  { label: 'Years Excellence', value: '8+', icon: <Award className="h-5 w-5" /> },
];

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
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

  const enhancedSlides: HeroSlideData[] = slides.map((slide) => ({
    ...slide,
    stats: slide.stats || DEFAULT_STATS,
  }));

  return (
    <section
      aria-label="Second School Classes highlights"
      className="ssc-hero-swiper relative overflow-hidden bg-slate-950"
    >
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
            ? { delay: 7000, disableOnInteraction: false, pauseOnMouseEnter: true }
            : false
        }
        pagination={{ clickable: true, dynamicBullets: true }}
        navigation={{
          prevEl: '.ssc-hero-prev',
          nextEl: '.ssc-hero-next',
        }}
        onSwiper={(instance) => {
          swiperRef.current = instance;
        }}
        onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
        className="w-full"
      >
        {enhancedSlides.map((slide, i) => (
          <SwiperSlide key={slide.id}>
            {({ isActive }) => (
              <div className="relative min-h-[500px] w-full sm:min-h-[560px] lg:min-h-[620px]">
                {slide.image_url ? (
                  <Image
                    src={slide.image_url}
                    alt={slide.title}
                    fill
                    priority={i === 0}
                    sizes="100vw"
                    className={cn(
                      'object-cover object-center transition-transform duration-1000 ease-out',
                      isActive && !prefersReduced ? 'scale-[1.03]' : 'scale-100'
                    )}
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-primary to-blue-950" />
                )}

                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-primary/70 to-slate-950/30" />

                <div className="container-wide relative flex min-h-[500px] items-center py-14 sm:min-h-[560px] lg:min-h-[620px] lg:py-20">
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                    animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: prefersReduced ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full max-w-3xl"
                  >
                    {slide.badge_text && (
                      <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/10 px-4 py-1.5 text-xs font-semibold text-gold backdrop-blur-sm">
                        <Sparkles className="h-3.5 w-3.5" />
                        {slide.badge_text}
                      </span>
                    )}

                    {/* Issue #8: Exactly ONE h1 on the page (first slide only); subsequent slides use h2 */}
                    {i === 0 ? (
                      <h1 className="mt-5 text-balance text-4xl font-extrabold leading-[1.12] tracking-tight text-white lg:text-5xl">
                        {slide.title}
                      </h1>
                    ) : (
                      <h2 className="mt-5 text-balance text-4xl font-extrabold leading-[1.12] tracking-tight text-white lg:text-5xl">
                        {slide.title}
                      </h2>
                    )}

                    {slide.subtitle && (
                      <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 lg:text-lg">
                        {slide.subtitle}
                      </p>
                    )}

                    {/* Issue #5: Sentence/title case instead of long all-caps */}
                    <div className="mt-8 flex flex-wrap gap-6">
                      {slide.stats?.map((stat) => (
                        <div key={stat.label} className="flex items-center gap-2.5">
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold">
                            {stat.icon}
                          </span>
                          <div className="hidden sm:block">
                            <p className="text-xs font-semibold text-slate-300">{stat.label}</p>
                            <p className="text-lg font-extrabold text-white">{stat.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-8 flex flex-wrap gap-3">
                      {slide.cta_primary_label && slide.cta_primary_href && (
                        <Link href={slide.cta_primary_href}>
                          <Button size="lg" variant="gold">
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
            className="ssc-hero-prev absolute left-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white hover:text-primary sm:flex lg:left-6"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            className="ssc-hero-next absolute right-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white hover:text-primary sm:flex lg:right-6"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {!prefersReduced && (
            <button
              type="button"
              onClick={toggleAutoplay}
              aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
              className="absolute bottom-5 right-5 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white hover:text-primary"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          )}

          <div className="absolute bottom-5 left-5 z-20 hidden sm:block">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 font-mono text-sm font-bold text-white backdrop-blur-sm">
              {String(activeIndex + 1).padStart(2, '0')}
              <span className="text-slate-300">/</span>
              <span className="text-slate-300">{String(slides.length).padStart(2, '0')}</span>
            </span>
          </div>
        </>
      )}
    </section>
  );
}
