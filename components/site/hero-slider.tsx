'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, Keyboard, Navigation, Pagination, A11y } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles, GraduationCap, Users, Award, BookOpen } from 'lucide-react';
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

  const handleSlideChange = (swiper: SwiperInstance) => {
    setActiveIndex(swiper.realIndex);
  };

  // Enhance slides with default stats if not provided
  const enhancedSlides: HeroSlideData[] = slides.map((slide) => ({
    ...slide,
    stats: slide.stats || DEFAULT_STATS,
  }));

  return (
    <section
      aria-label="Second School Classes highlights"
      className="ssc-hero-swiper relative overflow-hidden bg-slate-950"
    >
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-10 w-72 h-72 rounded-full bg-primary/10 blur-3xl float-slow" />
        <div className="absolute bottom-1/4 right-10 w-96 h-96 rounded-full bg-gold/10 blur-3xl float-medium" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-r from-primary/5 to-transparent blur-3xl float-fast" style={{ animationDelay: '4s' }} />
      </div>

      <Swiper
        modules={[Autoplay, EffectFade, Keyboard, Navigation, Pagination, A11y]}
        effect={prefersReduced ? 'slide' : 'fade'}
        fadeEffect={{ crossFade: true }}
        speed={prefersReduced ? 200 : 800}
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
        onSlideChange={handleSlideChange}
        className="w-full"
      >
        {enhancedSlides.map((slide, i) => (
          <SwiperSlide key={slide.id}>
            {({ isActive, isPrev, isNext }) => (
              <div className="relative min-h-[500px] w-full sm:min-h-[560px] lg:min-h-[640px] xl:min-h-[700px]">
                {/* Background Image */}
                {slide.image_url ? (
                  <Image
                    src={slide.image_url}
                    alt={slide.title}
                    fill
                    priority={i === 0}
                    sizes="100vw"
                    className={cn(
                      'object-cover object-center transition-transform duration-\[6000ms\] ease-out',
                      isActive && !prefersReduced ? 'scale-\[1.03\]' : 'scale-100'
                    )}
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-primary to-blue-950" />
                )}

                {/* Overlay Gradients */}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-primary/60 to-slate-950/20" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.18),transparent_50%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(37,99,235,0.12),transparent_40%)]" />

                {/* Pattern overlay */}
                <div className="absolute inset-0 opacity-[0.03] bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%23ffffff%22 fill-opacity=%220.1%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')]" />

                {/* Content */}
                <div className="container-wide relative flex min-h-[500px] items-center py-16 sm:min-h-[560px] lg:min-h-[640px] lg:py-24 xl:min-h-[700px]">
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 30 }}
                    animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                    transition={{ duration: prefersReduced ? 0 : 0.7, ease: [0.22, 1, 0.36, 1], delay: prefersReduced ? 0 : 0.1 }}
                    className="max-w-3xl w-full"
                  >
                    {/* Badge */}
                    {slide.badge_text && (
                      <motion.span
                        initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
                        animate={isActive ? { opacity: 1, scale: 1 } : { opacity: 0.5, scale: 0.95 }}
                        transition={{ duration: 0.4, delay: 0.2 }}
                        className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/15 px-4 py-1.5 text-xs font-bold tracking-wider text-amber-200 backdrop-blur-sm"
                      >
                        <motion.span
                          animate={{ rotate: [0, 10, -10, 0] }}
                          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                        >
                          <Sparkles className="h-4 w-4 text-amber-300" />
                        </motion.span>
                        {slide.badge_text}
                      </motion.span>
                    )}

                    {/* Title */}
                    <motion.h1
                      initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                      animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                      transition={{ duration: 0.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-5 text-balance text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-[3.2rem] xl:text-[3.6rem]"
                    >
                      {slide.title.split(' ').map((word, idx) => (
                        <span key={idx} className="relative inline-block">
                          {word}
                          {idx < slide.title.split(' ').length - 1 && ' '}
                        </span>
                      ))}
                    </motion.h1>

                    {/* Subtitle */}
                    {slide.subtitle && (
                      <motion.p
                        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                        animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                        transition={{ duration: 0.5, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        className="mt-5 max-w-xl text-[15px] sm:text-lg leading-relaxed text-slate-200/90"
                      >
                        {slide.subtitle}
                      </motion.p>
                    )}

                    {/* Stats Strip */}
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                      animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                      transition={{ duration: 0.5, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-8 flex flex-wrap gap-6 sm:gap-8"
                    >
                      {slide.stats?.map((stat, idx) => (
                        <motion.div
                          key={stat.label}
                          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                          animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 5 }}
                          transition={{ duration: 0.4, delay: 0.5 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                          className="flex items-center gap-2.5 sm:gap-3"
                        >
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-300 backdrop-blur-sm">
                            {stat.icon}
                          </span>
                          <div className="hidden sm:block">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300/70">{stat.label}</p>
                            <p className="text-lg font-extrabold text-white">{stat.value}</p>
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>

                    {/* CTAs */}
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                      animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                      transition={{ duration: 0.5, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-10 flex flex-wrap gap-3"
                    >
                      {slide.cta_primary_label && slide.cta_primary_href && (
                        <Link href={slide.cta_primary_href}>
                          <Button size="lg" variant="gold" className="group gap-2 shadow-xl shadow-gold/30">
                            {slide.cta_primary_label}
                            <motion.span
                              animate={{ x: [0, 4, 0] }}
                              transition={{ duration: 1.5, repeat: Infinity, delay: 1 }}
                            >
                              <ArrowRight className="h-4 w-4" />
                            </motion.span>
                          </Button>
                        </Link>
                      )}
                      {slide.cta_secondary_label && slide.cta_secondary_href && (
                        <Link href={slide.cta_secondary_href}>
                          <Button size="lg" variant="outlineLight" className="group gap-2">
                            {slide.cta_secondary_label}
                          </Button>
                        </Link>
                      )}
                    </motion.div>

                    {/* Trust indicators */}
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                      animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                      transition={{ duration: 0.5, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-12 flex flex-wrap items-center gap-4 text-sm text-slate-300/70"
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-green-400" />
                        Trusted by 2,500+ families
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-green-400" />
                        98% parent satisfaction
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-green-400" />
                        Free trial class available
                      </span>
                    </motion.div>
                  </motion.div>
                </div>
              </div>
            )}
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Navigation Controls */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            className="ssc-hero-prev absolute left-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:bg-white hover:text-primary hover:border-white/40 sm:flex lg:left-8"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            className="ssc-hero-next absolute right-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:bg-white hover:text-primary hover:border-white/40 sm:flex lg:right-8"
          >
            <ChevronRight className="h-6 w-6" />
          </button>

          {/* Autoplay Pause/Play */}
          {!prefersReduced && (
            <button
              type="button"
              onClick={toggleAutoplay}
              aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
              className="absolute bottom-6 right-6 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:bg-white hover:text-primary hover:border-white/40"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          )}

          {/* Slide Counter */}
          <div className="absolute bottom-6 left-6 z-20 hidden sm:block">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-white backdrop-blur-md">
              <span className="font-mono text-lg font-bold">
                {String(activeIndex + 1).padStart(2, '0')}
              </span>
              <span className="text-slate-300/60">/</span>
              <span className="font-mono text-lg font-bold text-slate-300/60">
                {String(slides.length).padStart(2, '0')}
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}