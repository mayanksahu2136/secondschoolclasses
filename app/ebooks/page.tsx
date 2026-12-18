import type { Metadata } from 'next';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { EbookLibrary } from '@/components/site/resource-libraries';
import { getPublishedEbooks } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Ebooks',
  description:
    'Digital ebooks and handbooks curated by Second School Classes faculty. Preview and download PDF-based study guides.',
  alternates: { canonical: '/ebooks' },
};

export default async function EbooksPage() {
  const ebooks = await getPublishedEbooks();

  return (
    <PublicShell>
      <section className="bg-primary py-14 lg:py-20">
        <div className="container-wide">
          <SectionHeading
            as="h1"
            light
            align="left"
            eyebrow="Learning Resources"
            title="Ebooks Library"
            subtitle="Digital handbooks and guides for focused revision. Only content the academy owns or has permission to distribute is published here."
          />
        </div>
      </section>
      <section className="py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <EbookLibrary ebooks={ebooks} />
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
