import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const routes = [
    '',
    '/about',
    '/classes',
    '/previous-year-papers',
    '/test-series',
    '/study-material',
    '/ebooks',
    '/contact',
    '/privacy-policy',
    '/terms',
    '/login',
    '/parent/login',
    '/register',
  ];
  return routes.map((r) => ({
    url: `${base}${r}`,
    lastModified: new Date(),
    changeFrequency: r === '' ? 'daily' : 'weekly',
    priority: r === '' ? 1 : 0.7,
  }));
}
