'use client';

import { useEffect, useRef, useState } from 'react';

export function useSiteSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive || !data?.settings) return;
        setSettings(data.settings);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return settings;
}

export function useScrollReveal() {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const targets = el.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);
  return ref;
}
