'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, A11y } from 'swiper/modules';
import { ArrowRight, Sparkles, GraduationCap, Users, Award, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { HeroSlide } from '@/lib/types';
import { cn } from '@/lib/utils';

import 'swiper/css';
import 'swiper/css/effect-fade';

interface HeroSlideData extends HeroSlide {
  stats?: Array<{ label: string; value: string; icon: React.ReactNode }>;
}

const DEFAULT_STATS = [
  { label: 'Students Enrolled', value: '2,500+', icon: <Users className="h-5 w-5" /> },
  { label: 'Expert Faculty', value: '25+', icon: <GraduationCap className="h-5 w-5" /> },
  { label: 'Courses Available', value: '15+', icon: <BookOpen className="h-5 w-5" /> },
  { label: 'Years Excellence', value: '8+', icon: <Award className="h-5 w-5" /> },
];

const LOCAL_HERO_IMAGES = [
  '/images/ssc/hero-classroom.jpg',
  '/images/ssc/hero-exam-prep.jpg',
  '/images/ssc/hero-mentorship.jpg',
];

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const prefersReduced = useReducedMotion();

  if (!slides || slides.length === 0) return null;

  const enhancedSlides: HeroSlideData[] = slides.map((slide, idx) => ({
    ...slide,
    image_url: LOCAL_HERO_IMAGES[idx] || slide.image_url || LOCAL_HERO_IMAGES[0],
    stats: slide.stats || DEFAULT_STATS,
  }));

  return (
    <section
      aria-label="Second School Classes highlights"
      className="relative overflow-hidden bg-slate-950"
    >
      {/* STRICT client requirement: 1-second continuous fade loop, NO arrows, NO dots, NO numbers, NO pause button, NO hover pause */}
      <Swiper
        modules={[Autoplay, EffectFade, A11y]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        speed={prefersReduced ? 200 : 750}
        loop={enhancedSlides.length > 1}
        allowTouchMove={true}
        autoplay={
          enhancedSlides.length > 1
            ? {
                delay: 1000,
                disableOnInteraction: false,
                pauseOnMouseEnter: false,
              }
            : false
        }
        className="w-full"
      >
        {enhancedSlides.map((slide, i) => (
          <SwiperSlide key={slide.id}>
            {({ isActive }) => (
              <div className="relative min-h-[540px] w-full sm:min-h-[600px] lg:min-h-[680px]">
                <Image
                  src={slide.image_url}
                  alt={slide.title}
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  className={cn(
                    'object-cover object-center transition-transform duration-1000 ease-out',
                    isActive && !prefersReduced ? 'scale-[1.04]' : 'scale-100'
                  )}
                />

                {/* Cinematic depth & left-side legibility veil */}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/65 to-slate-950/20" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/20" />

                <div className="container-wide relative flex min-h-[540px] items-center py-16 sm:min-h-[600px] lg:min-h-[680px] lg:py-24">
                  <motion.div
                    initial={false}
                    animate={
                      prefersReduced
                        ? { opacity: 1, y: 0 }
                        : isActive
                          ? { opacity: 1, y: 0 }
                          : { opacity: 0, y: 12 }
                    }
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full max-w-3xl"
                  >
                    {slide.badge_text && (
                      <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/10 px-4 py-1.5 text-xs font-semibold text-gold backdrop-blur-sm">
                        <Sparkles className="h-3.5 w-3.5" />
                        {slide.badge_text}
                      </span>
                    )}

                    {/* Single semantic H1 on first slide; H2 on subsequent slides */}
                    {i === 0 ? (
                      <h1 className="mt-5 text-balance font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white lg:text-5xl">
                        {slide.title}
                      </h1>
                    ) : (
                      <h2 className="mt-5 text-balance font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white lg:text-5xl">
                        {slide.title}
                      </h2>
                    )}

                    {slide.subtitle && (
                      <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 lg:text-lg">
                        {slide.subtitle}
                      </p>
                    )}

                    <div className="mt-8 flex flex-wrap gap-6">
                      {slide.stats?.map((stat) => (
                        <div key={stat.label} className="flex items-center gap-2.5">
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold backdrop-blur-sm">
                            {stat.icon}
                          </span>
                          <div className="hidden sm:block">
                            <p className="text-xs font-semibold text-slate-300">{stat.label}</p>
                            <p className="text-lg font-extrabold text-white">{stat.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-9 flex flex-wrap gap-3">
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
    </section>
  );
}
