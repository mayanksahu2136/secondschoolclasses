import type { Metadata } from 'next';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { PaperLibrary } from '@/components/site/paper-library';
import { getPublishedQuestionPapers } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Previous Year Question Papers',
  description:
    'Browse and download previous year question papers by class, subject, board and year. PDF previews and downloads available.',
  alternates: { canonical: '/previous-year-papers' },
};

export default async function PapersPage() {
  const papers = await getPublishedQuestionPapers();

  return (
    <PublicShell>
      <section className="bg-primary py-14 lg:py-20">
        <div className="container-wide">
          <SectionHeading
            as="h1"
            light
            align="left"
            eyebrow="Learning Resources"
            title="Previous Year Question Papers"
            subtitle="Practice with real exam patterns. Filter by class, subject, board, year and paper type - then preview or download."
          />
        </div>
      </section>
      <section className="py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <PaperLibrary papers={papers} />
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
