import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://secondschoolclasses.com';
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
    '/register',
  ];
  return routes.map((r) => ({
    url: `${base}${r}`,
    lastModified: new Date(),
    changeFrequency: r === '' ? 'daily' : 'weekly',
    priority: r === '' ? 1 : 0.7,
  }));
}
