import type { Metadata } from 'next';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { MaterialLibrary } from '@/components/site/resource-libraries';
import { getPublishedStudyMaterials } from '@/lib/queries';
import { ArrowRight, Sparkles, BookOpen, GraduationCap, FileText, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Study Material',
  description:
    'Chapter-wise study material for Class 6-12: notes, worksheets and practice sets. Search, preview and download PDFs.',
  alternates: { canonical: '/study-material' },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Study Material | Second School Classes',
    description: 'Structured notes, worksheets and practice sets organised by class, subject and chapter.',
  },
};

const MATERIAL_BENEFITS = [
  { icon: CheckCircle2, title: 'Chapter-Wise Notes', desc: 'Concise, exam-focused notes for every chapter in the syllabus.' },
  { icon: CheckCircle2, title: 'Practice Worksheets', desc: 'Graded exercises from basic to advanced for complete mastery.' },
  { icon: CheckCircle2, title: 'Formula Sheets', desc: 'Quick-reference formula compilations for last-minute revision.' },
  { icon: CheckCircle2, title: 'Curated by Experts', desc: 'Created by faculty with decades of board exam experience.' },
];

export default async function StudyMaterialPage() {
  const materials = await getPublishedStudyMaterials();

  return (
    <PublicShell>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-primary py-14 lg:py-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-primary/20 blur-3xl" />
        </div>
        <div className="container-wide relative">
          <MotionDiv
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <SectionHeading
              as="h1"
              light
              align="left"
              eyebrow="Learning Resources"
              title="Free Study Material"
              subtitle="Structured notes, worksheets and practice sets organised by class, subject and chapter."
            />
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/test-series">
                <Button size="lg" variant="gold" className="gap-2">
                  Practice Tests <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/ebooks">
                <Button size="lg" variant="outlineLight" className="gap-2">
                  <GraduationCap className="h-4 w-4" />
                  Digital Ebooks
                </Button>
              </Link>
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="bg-muted/40 py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow="What you get"
              title="Comprehensive study support"
              subtitle="Every resource is crafted to complement classroom learning and build exam readiness."
            />
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {MATERIAL_BENEFITS.map((benefit, i) => (
                <MotionDiv
                  key={benefit.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex gap-3 rounded-2xl border bg-card p-5 transition-all duration-300 hover:border-primary/30 hover:shadow-card-hover">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green/10 text-green">
                      <benefit.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-extrabold">{benefit.title}</h3>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{benefit.desc}</p>
                    </div>
                  </div>
                </MotionDiv>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Materials Library */}
      <section className="py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <MaterialLibrary materials={materials} />
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="py-10 lg:py-14">
        <div className="container-wide">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center rounded-3xl border bg-gradient-to-r from-primary via-slate-900 to-primary p-8 sm:p-12 text-white">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Need more structured preparation?</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-200/80">
                Join our courses for live classes, doubt solving, regular tests, and personal mentoring.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/classes">
                  <Button size="lg" variant="gold" className="gap-2 w-full sm:w-auto">
                    Explore Courses <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/contact?enquiry=true">
                  <Button size="lg" variant="outlineLight" className="w-full sm:w-auto">
                    Get Counselling
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}