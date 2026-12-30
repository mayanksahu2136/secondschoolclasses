export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit && !explicit.includes('localhost') && !explicit.includes('127.0.0.1')) {
    return explicit.replace(/\/+$/, '');
  }
  if (explicit && process.env.NODE_ENV !== 'production') {
    return explicit.replace(/\/+$/, '');
  }
  return 'https://secondschoolclasses.maygam.workers.dev';
}
