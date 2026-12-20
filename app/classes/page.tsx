import type { Metadata } from 'next';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { CourseGrid } from '@/components/site/course-grid';
import { getPublishedCourses } from '@/lib/queries';
import { Sparkles, ArrowRight, BookOpen, GraduationCap, Users, Award } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Classes',
  description:
    'Explore coaching programmes for Class 6-12: foundation courses, board exam preparation, subject-wise coaching and competitive exam readiness.',
  alternates: { canonical: '/classes' },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Classes & Programmes | Second School Classes',
    description: 'Structured coaching programmes for Class 6-12 with expert faculty, small batches, and flexible learning modes.',
  },
};

const PROGRAMME_HIGHLIGHTS = [
  { icon: BookOpen, title: 'Concept-First Teaching', desc: 'Deep fundamentals before rote memorisation so knowledge sticks for life.' },
  { icon: Users, title: 'Small Focused Batches', desc: 'Personal mentoring so every student gets individual doubt resolution.' },
  { icon: GraduationCap, title: 'Expert Faculty', desc: 'Qualified educators who explain every concept patiently and thoroughly.' },
  { icon: Award, title: 'Proven Results', desc: 'Consistent topper production across board exams year after year.' },
];

export default async function ClassesPage() {
  const courses = await getPublishedCourses();

  return (
    <PublicShell>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-primary py-16 lg:py-24">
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
              eyebrow="Our Programmes"
              title="Find the right programme"
              subtitle="Every programme is structured around concepts, practice and measurable progress. Search and filter to find the right fit."
            />
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/contact?enquiry=true">
                <Button size="lg" variant="gold" className="gap-2">
                  Get Counselling <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="#courses">
                <Button size="lg" variant="outlineLight">Browse Courses</Button>
              </Link>
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* Programme Highlights */}
      <section className="bg-muted/40 py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow="Why our classes"
              title="Built for student success"
              subtitle="Every feature of our programmes is designed around how students actually learn and excel."
            />
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PROGRAMME_HIGHLIGHTS.map((highlight, i) => (
                <MotionDiv
                  key={highlight.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-5 transition-all duration-300 hover:border-primary/30 hover:shadow-card-hover">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/8 text-primary">
                      <highlight.icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-[15px] font-extrabold">{highlight.title}</h3>
                    <p className="text-[13.5px] leading-relaxed text-muted-foreground">{highlight.desc}</p>
                  </div>
                </MotionDiv>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Courses Grid */}
      <section id="courses" className="py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <CourseGrid courses={courses} />
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 lg:py-16">
        <div className="container-wide">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center rounded-3xl border bg-gradient-to-r from-primary via-slate-900 to-primary p-8 sm:p-12 text-white">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold">Still not sure which programme fits?</h2>
              <p className="mt-4 text-[15px] sm:text-lg leading-relaxed text-slate-200/80">
                Our academic counsellors can help you choose the right course based on your class, goals, and learning style.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/contact?enquiry=true">
                  <Button size="lg" variant="gold" className="gap-2 w-full sm:w-auto">
                    Get Free Counselling <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="lg" variant="outlineLight" className="w-full sm:w-auto">
                    Apply for Admission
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