import type { Metadata } from 'next';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { FinalCta } from '@/components/site/final-cta';
import { getWebsiteSettings } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Second School Classes collects, uses and protects your information.',
  alternates: { canonical: '/privacy-policy' },
};

const DEFAULT_PRIVACY = `1. Information We Collect
When you submit an enquiry or create a student account, we collect the details you provide: name, parent/guardian name, mobile number, email address, class of interest and your message.

2. How We Use It
We use your information only to respond to enquiries, manage admissions, deliver classes and learning resources, and communicate important updates.

3. Storage & Security
Data is stored on PostgreSQL with hashed passwords and server-validated sessions. Access is limited to authorised staff.

4. Your Rights
You may request access to, correction of, or deletion of your personal information by contacting us using the details on the Contact page.`;

export default async function PrivacyPage() {
  const settings = await getWebsiteSettings();
  const content = settings.privacy_policy_content?.trim() || DEFAULT_PRIVACY;
  const blocks = content.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

  return (
    <PublicShell initialSettings={settings}>
      <section className="bg-primary py-14">
        <div className="container-wide">
          <SectionHeading as="h1" light align="left" eyebrow="Legal" title="Privacy Policy" />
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
