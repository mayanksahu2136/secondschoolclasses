'use client';

import Image from 'next/image';
import { useReducedMotion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, A11y } from 'swiper/modules';
import type { HeroSlide } from '@/lib/types';

import 'swiper/css';
import 'swiper/css/effect-fade';

const LOCAL_HERO_IMAGES = [
  '/images/ssc/hero-classroom.jpg',
  '/images/ssc/hero-exam-prep.jpg',
  '/images/ssc/hero-mentorship.jpg',
];

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const prefersReduced = useReducedMotion();

  if (!slides || slides.length === 0) return null;

  const enhancedSlides = slides.map((slide, idx) => ({
    ...slide,
    image_url: slide.image_url?.trim() || LOCAL_HERO_IMAGES[idx % LOCAL_HERO_IMAGES.length],
  }));

  return (
    <section
      aria-label="Second School Classes highlights"
      className="relative w-full overflow-hidden bg-slate-950"
    >
      {/* STRICT client requirement: full-width 7:2 (3.5:1) banner matching /classes PageHero height, 1-second continuous fade loop, image-only, NO arrows, NO dots, NO numbers, NO pause button, NO hover pause */}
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
            <div className="relative aspect-[7/2] w-full bg-slate-950">
              <Image
                src={slide.image_url}
                alt={slide.title || `Second School Classes slide ${i + 1}`}
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover object-center"
              />
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
