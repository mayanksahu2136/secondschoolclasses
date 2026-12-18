import type { Metadata } from 'next';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { FinalCta } from '@/components/site/final-cta';
import { getWebsiteSettings } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms of use for the Second School Classes website and services.',
  alternates: { canonical: '/terms' },
};

const DEFAULT_TERMS = `1. Use of the Website
By using this website, you agree to use it lawfully and respectfully. Student accounts are personal and must not be shared.

2. Learning Resources
Question papers, study material and ebooks are provided for personal educational use. Redistribution or commercial use is not permitted.

3. Enrolment & Fees
Admission is confirmed only after formal enrolment with the academy.

4. Content Accuracy
Course availability, timings and schedules may be updated by the academy at any time.`;

export default async function TermsPage() {
  const settings = await getWebsiteSettings();
  const content = settings.terms_content?.trim() || DEFAULT_TERMS;
  const blocks = content.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

  return (
    <PublicShell initialSettings={settings}>
      <section className="bg-primary py-14">
        <div className="container-wide">
          <SectionHeading as="h1" light align="left" eyebrow="Legal" title="Terms & Conditions" />
        </div>
      </section>
      <section className="py-12">
        <div className="container-wide max-w-3xl space-y-6 text-[14.5px] leading-relaxed text-muted-foreground">
          {blocks.map((block, idx) => {
            const lines = block.split('\n');
            const heading = lines.length > 1 ? lines[0] : null;
            const body = lines.length > 1 ? lines.slice(1).join('\n') : block;
            return (
              <div key={idx}>
                {heading && <h2 className="text-lg font-extrabold text-foreground">{heading}</h2>}
                <p className="mt-2 whitespace-pre-line">{body}</p>
              </div>
            );
          })}
        </div>
      </section>
      <FinalCta settings={settings} />
    </PublicShell>
  );
}
