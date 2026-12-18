import type { Metadata } from 'next';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { MaterialLibrary } from '@/components/site/resource-libraries';
import { getPublishedStudyMaterials } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Study Material',
  description:
    'Chapter-wise study material for Class 6-12: notes, worksheets and practice sets. Search, preview and download PDFs.',
  alternates: { canonical: '/study-material' },
};

export default async function StudyMaterialPage() {
  const materials = await getPublishedStudyMaterials();

  return (
    <PublicShell>
      <section className="bg-primary py-14 lg:py-20">
        <div className="container-wide">
          <SectionHeading
            as="h1"
            light
            align="left"
            eyebrow="Learning Resources"
            title="Study Material"
            subtitle="Structured notes, worksheets and practice sets organised by class, subject and chapter."
          />
        </div>
      </section>
      <section className="py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <MaterialLibrary materials={materials} />
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
