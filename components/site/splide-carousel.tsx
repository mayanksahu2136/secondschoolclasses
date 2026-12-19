'use client';

import { Splide, SplideSlide } from '@splidejs/react-splide';
import '@splidejs/splide/css';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function SplideCarousel({
  children,
  perPage = 3,
  gap = '1.25rem',
  autoplay = true,
  label = 'Carousel',
  className,
}: {
  children: React.ReactNode[];
  perPage?: number;
  gap?: string;
  autoplay?: boolean;
  label?: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const count = children.length;
  if (count === 0) return null;

  return (
    <div className={cn('ssc-splide', className)}>
      <Splide
        aria-label={label}
        options={{
          type: count > perPage ? 'loop' : 'slide',
          perPage: Math.min(perPage, count),
          perMove: 1,
          gap,
          autoplay: autoplay && !prefersReduced && count > 1,
          interval: 4500,
          pauseOnHover: true,
          pauseOnFocus: true,
          arrows: count > 1,
          pagination: count > 1,
          drag: count > 1,
          speed: prefersReduced ? 150 : 600,
          keyboard: 'focused',
          breakpoints: {
            1024: { perPage: Math.min(2, count) },
            640: { perPage: 1, gap: '0.75rem', arrows: false },
          },
        }}
      >
        {children.map((node, i) => (
          <SplideSlide key={i} className="pb-2">
            {node}
          </SplideSlide>
        ))}
      </Splide>
    </div>
  );
}
