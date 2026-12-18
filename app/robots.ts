import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/student', '/test-series/'],
    },
    sitemap: 'https://secondschoolclasses.com/sitemap.xml',
  };
}
