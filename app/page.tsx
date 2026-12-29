import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { MotionDiv, MotionLi } from '@/components/site/motion-elements';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  LineChart,
  Mail,
  MapPin,
  Megaphone,
  MonitorSmartphone,
  Phone,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Users2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { HeroSlider } from '@/components/site/hero-slider';
import { SplideCarousel } from '@/components/site/splide-carousel';
import { MotionFadeUp, SpotlightCard } from '@/components/site/motion-primitives';
import { ImageMaskReveal, ParallaxFrame } from '@/components/site/cinematic-motion';
import { Reveal } from '@/components/site/reveal';
import { AnimatedCounter } from '@/components/site/animated-counter';
import { TestimonialCarousel } from '@/components/site/testimonial-carousel';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { TrustStats } from '@/components/site/trust-stats';
import { WhyChooseUs } from '@/components/site/why-choose-us';
import { LearningProcess } from '@/components/site/learning-process';
import { FacultyShowcase } from '@/components/site/faculty-showcase';
import { FinalCta } from '@/components/site/final-cta';
import { WhatsAppIcon } from '@/components/site/floating-contact';
import { SSC_CONTACT, buildTelHref, buildWhatsAppHref } from '@/lib/site-contact';
import {
  getWebsiteSettings,
  getPublishedCourses,
  getPublishedFaculty,
  getPublishedTestimonials,
  getPublishedAchievements,
  getPublishedFaqs,
  getPublishedAnnouncements,
} from '@/lib/queries';
import { getPublishedHeroSlides, getUpcomingBatches } from '@/lib/queries-v3';
import type {
  Achievement,
  Announcement,
  Batch,
  Course,
  Faq,
  Faculty,
  HeroSlide,
  Testimonial,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: {
    default: 'Second School Classes — Premium Academic Coaching for Class 6–12',
    template: '%s | Second School Classes',
  },
  description:
    'Structured offline & online coaching for Class 6–12 with expert faculty, weekly mock tests, concept-based learning, and transparent parent progress tracking. Admissions open.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'Second School Classes',
    title: 'Second School Classes — Premium Academic Coaching',
    description:
      'Structured classes, expert faculty, test series, previous year papers, study material and ebooks for Class 6-12. Your second school, your first step towards success.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Second School Classes - Premium Academic Coaching',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Second School Classes — Premium Academic Coaching',
    description: 'Structured coaching for Class 6-12 with expert faculty, weekly tests, and parent progress tracking.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const RESOURCES = [
  {
    icon: FileText,
    title: 'Previous Year Papers',
    text: 'Board and school exam papers organised by class, subject, board, and year — preview and download free.',
    href: '/previous-year-papers',
    cta: 'Browse PYQs',
  },
  {
    icon: ClipboardCheck,
    title: 'Online Test Series',
    text: 'Timed mock tests with instant scorecards, solution review, and performance history inside your portal.',
    href: '/test-series',
    cta: 'View Tests',
  },
  {
    icon: BookOpen,
    title: 'Free Study Material',
    text: 'Chapter-wise notes, formula sheets, and curated revision sets crafted by our subject faculty.',
    href: '/study-material',
    cta: 'Access Notes',
  },
  {
    icon: GraduationCap,
    title: 'Digital Ebooks',
    text: 'Concise digital handbooks and exam guides built for focused self-study and last-mile revision.',
    href: '/ebooks',
    cta: 'Explore Ebooks',
  },
];

function modeLabel(mode: Course['mode']) {
  if (mode === 'online') return 'Online';
  if (mode === 'offline') return 'Offline';
  return 'Online + Offline';
}

async function getHomeData() {
  const [settings, slides, courses, batches, faculty, testimonials, achievements, faqs, announcements] =
    await Promise.all([
      getWebsiteSettings(),
      getPublishedHeroSlides(),
      getPublishedCourses(),
      getUpcomingBatches(),
      getPublishedFaculty(),
      getPublishedTestimonials(),
      getPublishedAchievements(),
      getPublishedFaqs(),
      getPublishedAnnouncements(4),
    ]);
  return {
    settings,
    slides: slides as HeroSlide[],
    courses: courses as Course[],
    batches: batches as Batch[],
    faculty: faculty as Faculty[],
    testimonials: testimonials as Testimonial[],
    achievements: achievements as Achievement[],
    faqs: faqs as Faq[],
    announcements: announcements as Announcement[],
  };
}

export default async function HomePage() {
  const { settings, slides, courses, batches, faculty, testimonials, achievements, faqs, announcements } =
    await getHomeData();

  // Prepare stats from settings or actual data
  const stats = [
    { label: 'Students Enrolled', value: Number(settings.stat_students || 2500), icon: <Users className="h-5 w-5" />, suffix: '+' },
    { label: 'Expert Faculty', value: Number(settings.stat_faculty || faculty.length || 25), icon: <GraduationCap className="h-5 w-5" />, suffix: '+' },
    { label: 'Courses Available', value: Number(settings.stat_courses || courses.length || 15), icon: <BookOpen className="h-5 w-5" />, suffix: '+' },
    { label: 'Years of Excellence', value: Number(settings.stat_years || 8), icon: <Trophy className="h-5 w-5" />, suffix: '+' },
  ];

  const toppers = achievements.filter((a: any) => a.is_topper);
  const regularAchievements = achievements.filter((a: any) => !a.is_topper);
  const studentTestimonials = testimonials.filter((t: any) => (t.role || 'student') === 'student');
  const parentTestimonials = testimonials.filter((t: any) => t.role === 'parent');

  const aboutHomeImage = '/images/ssc/about-mentoring.jpg';

  const fallbackSlides: HeroSlide[] =
    slides.length > 0
      ? slides
      : [
          {
            id: 'fallback-1',
            title: settings.hero_headline || 'Building Toppers Through Concept Clarity & Mentorship',
            subtitle:
              settings.hero_subtext ||
              'Structured offline & online coaching for Class 6–12 with small batches, weekly mock tests, and dedicated parent progress tracking.',
            badge_text: settings.hero_badge || 'Admissions Open · 2025–26 Session',
            cta_primary_label: settings.hero_primary_cta || 'Explore Courses',
            cta_primary_href: '/classes',
            cta_secondary_label: settings.hero_secondary_cta || 'Enquire Now',
            cta_secondary_href: '/contact?enquiry=true',
            image_url:
              settings.hero_image || '/images/ssc/hero-classroom.jpg',
            sort_order: 1,
            is_active: true,
            stats: [
              { label: 'Students Enrolled', value: '2,500+', icon: <Users className="h-5 w-5" /> },
              { label: 'Expert Faculty', value: '25+', icon: <GraduationCap className="h-5 w-5" /> },
              { label: 'Courses Available', value: '15+', icon: <BookOpen className="h-5 w-5" /> },
              { label: 'Years Excellence', value: '8+', icon: <Award className="h-5 w-5" /> },
            ],
          },
        ];

  const phone = settings.contact_phone || SSC_CONTACT.phone;
  const email = settings.contact_email || SSC_CONTACT.email;
  const address = settings.contact_address || SSC_CONTACT.address;
  const timings = settings.contact_hours || settings.contact_timings || SSC_CONTACT.hours;
  const telHref = buildTelHref(phone);
  const whatsappHref = buildWhatsAppHref(phone, settings.social_whatsapp);

  return (
    <PublicShell initialSettings={settings}>
      {/* Live announcements ticker */}
      {announcements.length > 0 && (
        <MotionDiv
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="border-b bg-gradient-to-r from-primary via-secondary to-primary py-2 text-white"
        >
          <div className="container-wide flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs sm:text-sm">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-gold">
              <Megaphone className="h-3.5 w-3.5" />
              {announcements[0].title}:
            </span>
            <span className="text-white">{announcements[0].body}</span>
          </div>
        </MotionDiv>
      )}

      {/* 1. Hero Slider */}
      <HeroSlider slides={fallbackSlides} />

      {/* 2. Trust Statistics */}
      <TrustStats
        stats={stats}
        note={settings.stats_note || 'Based on cumulative data since inception. Individual results may vary.'}
      />

      {/* 3. About Second School Classes */}
      <section className="py-16 lg:py-24">
        <div className="container-wide grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <Reveal>
            <div className="relative">
              <ImageMaskReveal className="rounded-2xl shadow-card-elevated ring-1 ring-border">
                <ParallaxFrame offset={24} className="aspect-[4/3]">
                  <Image
                    src={aboutHomeImage}
                    alt="Teacher mentoring students closely in a classroom at Second School Classes"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </ParallaxFrame>
              </ImageMaskReveal>
              <div className="mt-4 sm:absolute sm:-bottom-5 sm:-right-5 sm:mt-0 sm:max-w-[260px]">
                <MotionDiv
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card-elevated"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-primary">Student &amp; Parent Sync</p>
                    <p className="text-xs text-muted-foreground">Attendance, scores &amp; feedback in one place</p>
                  </div>
                </MotionDiv>
              </div>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <SectionHeading
              as="h1"
              align="left"
              eyebrow="About us"
              title={settings.about_home_title || 'A second home where students truly master concepts'}
              subtitle={
                settings.about_intro ||
                'Second School Classes combines structured school-curriculum teaching with small batch mentoring, regular testing, and transparent parent communication.'
              }
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border bg-card p-4">
                <p className="text-sm font-extrabold text-primary">Our Mission</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {settings.about_mission ||
                    'Build lasting academic confidence through clarity, discipline, and personal guidance.'}
                </p>
              </div>
              <div className="rounded-2xl border bg-card p-4">
                <p className="text-sm font-extrabold text-primary">Our Vision</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {settings.about_vision ||
                    'Empower every Class 6–12 student to excel in boards and competitive foundations.'}
                </p>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/about">
                <Button className="gap-2">
                  Learn More <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="outline">Apply for Admission</Button>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. Why Choose Us */}
      <WhyChooseUs
        eyebrow={settings.why_us_eyebrow || 'Why choose us'}
        title={settings.why_us_title || 'Built around how students actually excel'}
        subtitle="Every feature is designed around real student needs — from concept clarity to measurable progress."
      />

      {/* 5. Courses Section */}
      <section className="py-16 lg:py-24">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow={settings.classes_eyebrow || 'Our programmes'}
              title={settings.classes_title || 'Structured coaching for every stage'}
              subtitle={
                settings.classes_subtitle ||
                'Class 6–12 programmes in classroom, live online, and hybrid modes — search and filter to find your fit.'
              }
            />
          </Reveal>
          {courses.length > 0 ? (
            <Reveal delay={100}>
              <SplideCarousel perPage={3} label="Courses and programmes" className="mt-10">
                {courses.slice(0, 9).map((course) => (
                  <Card key={course.id} className="group flex h-full flex-col overflow-hidden pt-0 transition-all hover:border-primary/30 hover:shadow-card-hover">
                    <div className="relative aspect-[16/9]">
                      {course.image_url ? (
                        <Image
                          src={course.image_url}
                          alt={course.title}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10">
                          <GraduationCap className="h-11 w-11 text-primary/40" />
                        </div>
                      )}
                      <Badge className="absolute left-3 top-3 bg-white/95 text-primary hover:bg-white/95">
                        {modeLabel(course.mode)}
                      </Badge>
                    </div>
                    <CardContent className="flex flex-1 flex-col gap-3 pt-5">
                      <h3 className="text-lg font-extrabold text-foreground">{course.title}</h3>
                      <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {course.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(course.subjects || []).slice(0, 3).map((s) => (
                          <Badge key={s} variant="secondary" className="text-xs font-semibold">
                            {s}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-xs font-semibold text-muted-foreground">{course.grades}</p>
                      <div className="mt-auto flex gap-2 pt-2">
                        <Link href={`/classes/${course.slug}`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full">
                            Details
                          </Button>
                        </Link>
                        <Link href={`/contact?enquiry=true&course=${course.slug}`} className="flex-1">
                          <Button size="sm" className="w-full">Enquire</Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </SplideCarousel>
            </Reveal>
          ) : (
            <Reveal delay={100}>
              <div className="mt-10 rounded-2xl border border-dashed bg-card p-10 text-center">
                <GraduationCap className="mx-auto h-10 w-10 text-primary/40" />
                <p className="mt-3 text-base font-bold text-foreground">New session batches are being published</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Submit an enquiry below to get the latest Class 6–12 timetable and fee structure.
                </p>
              </div>
            </Reveal>
          )}
          <div className="mt-10 text-center">
            <Link href="/classes">
              <Button variant="outline" size="lg" className="gap-2">
                View All Classes <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Upcoming Batches */}
      {batches.length > 0 && (
        <section className="border-y bg-slate-950 py-14 text-white lg:py-20">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                light
                eyebrow="Upcoming batches"
                title="Join the next cohort"
                subtitle="Limited seat batches starting soon — book your counselling slot early."
              />
            </Reveal>
            <Reveal delay={100}>
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {batches.slice(0, 6).map((b) => (
                  <div
                    key={b.id}
                    className="relative rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-sm transition-all duration-300 hover:border-gold/50 hover:bg-white/10 hover:shadow-[0_0_30px_rgba(245,158,11,0.15)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge className="bg-gold text-slate-950 hover:bg-gold">
                          {b.mode.toUpperCase()}
                        </Badge>
                        <h3 className="mt-3 text-base font-extrabold">{b.name}</h3>
                      </div>
                      {b.class_label && (
                        <span className="text-xs font-semibold text-slate-300">{b.class_label}</span>
                      )}
                    </div>
                    {b.schedule_text && (
                      <p className="mt-2.5 flex items-center gap-2 text-xs text-slate-300">
                        <Clock className="h-3.5 w-3.5 text-gold" />
                        {b.schedule_text}
                      </p>
                    )}
                    {b.start_date && (
                      <p className="mt-1.5 flex items-center gap-2 text-xs text-slate-300">
                        <CalendarDays className="h-3.5 w-3.5 text-gold" />
                        Starts {new Date(b.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    )}
                    <Link href="/register" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-gold hover:underline">
                      Apply for this batch <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 7. Learning Process */}
      <LearningProcess
        eyebrow="Teaching methodology"
        title="A proven 5-step learning cycle"
        subtitle="Consistent structure helps average learners become confident top performers."
      />

      {/* 8. Free Study Resources */}
      <section className="relative overflow-hidden bg-slate-950 py-16 text-white lg:py-24">
        <Image
          src="/images/ssc/banner-library.jpg"
          alt="Academic study library and revision notebooks"
          fill
          sizes="100vw"
          className="object-cover object-center opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/95 via-primary/90 to-slate-950/95" />
        <div className="container-wide relative">
          <Reveal>
            <SectionHeading
              light
              eyebrow={settings.resources_eyebrow || 'Free learning hub'}
              title={settings.resources_title || 'Papers, Notes, Ebooks & Online Tests'}
              subtitle="Access curated academic resources anytime — online, structured, and exam-ready."
            />
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {RESOURCES.map((r, i) => (
                <MotionDiv
                  key={r.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link href={r.href} className="block h-full">
                    <div className="flex h-full flex-col rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:bg-white/10 hover:shadow-[0_0_30px_rgba(245,158,11,0.15)]">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gold/15 text-gold">
                        <r.icon className="h-6 w-6" />
                      </div>
                      <h3 className="mt-4 text-base font-extrabold">{r.title}</h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-300">{r.text}</p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-gold">
                        {r.cta} <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </MotionDiv>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 9. Toppers & Achievements */}
      {achievements.length > 0 && (
        <section className="py-16 lg:py-24">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                eyebrow="Results & toppers"
                title="Celebrating excellence every year"
                subtitle={settings.achievements_subtitle || settings.stats_note}
              />
            </Reveal>
            {toppers.length > 0 && (
              <Reveal delay={100}>
                <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {toppers.map((a: any, idx) => (
                    <MotionDiv
                      key={a.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Card className="overflow-hidden border-gold/60 bg-gradient-to-b from-gold/10 to-card">
                        <CardContent className="flex items-center gap-4 pt-6">
                          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-muted ring-2 ring-gold/50">
                            {a.photo_url ? (
                              <Image src={a.photo_url} alt={a.student_name || 'Topper'} fill className="object-cover" />
                            ) : (
                              <Trophy className="absolute inset-0 m-auto h-8 w-8 text-gold" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <Badge className="mb-1.5 bg-gold text-slate-950 hover:bg-gold">
                              {a.score_label || 'Top Performer'}
                            </Badge>
                            <p className="truncate text-base font-extrabold">{a.student_name}</p>
                            <p className="text-xs font-semibold text-secondary">
                              {a.exam_name} · {a.class_label} ({a.session_label})
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </MotionDiv>
                  ))}
                </div>
              </Reveal>
            )}
            {regularAchievements.length > 0 && (
              <Reveal delay={200}>
                <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {regularAchievements.map((a: any, i) => (
                    <MotionDiv
                      key={a.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Card className="h-full">
                        <CardContent className="flex gap-4 pt-6">
                          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                            {a.photo_url ? (
                              <Image src={a.photo_url} alt={a.student_name || 'Student'} fill className="object-cover" />
                            ) : (
                              <Award className="absolute inset-0 m-auto h-6 w-6 text-primary/40" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-base font-extrabold">{a.student_name}</p>
                            <p className="text-xs font-semibold text-secondary">
                              {a.exam_name} - {a.class_label} ({a.session_label})
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">{a.details}</p>
                          </div>
                        </CardContent>
                      </Card>
                    </MotionDiv>
                  ))}
                </div>
              </Reveal>
            )}
          </div>
        </section>
      )}

      {/* 10. Faculty Showcase */}
      {faculty.length > 0 && (
        <FacultyShowcase
          faculty={faculty}
          eyebrow={settings.faculty_eyebrow || 'Our faculty'}
          title={settings.faculty_title || 'Dedicated mentors who care'}
          subtitle={
            settings.faculty_subtitle ||
            'Experienced subject specialists committed to clarity, discipline, and student growth.'
          }
        />
      )}

      {/* 11. Latest Announcements */}
      {announcements.length > 0 && (
        <section className="py-14 lg:py-20">
          <div className="container-wide">
            <Reveal>
              <SectionHeading eyebrow="Latest updates" title="Announcements & notices" />
            </Reveal>
            <Reveal delay={100}>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {announcements.map((a: any, idx) => (
                  <MotionDiv
                    key={a.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.5, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Card className="h-full border-l-4 border-l-secondary">
                      <CardContent className="pt-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary">
                            <Megaphone className="h-3.5 w-3.5" />
                            {a.is_pinned ? 'Pinned Notice' : 'Announcement'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {a.created_at ? new Date(a.created_at).toLocaleDateString('en-IN') : ''}
                          </span>
                        </div>
                        <h3 className="mt-2 text-base font-extrabold">{a.title}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>
                      </CardContent>
                    </Card>
                  </MotionDiv>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 12. Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-muted/40 py-16 lg:py-24">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                eyebrow="Testimonials"
                title="Trusted by students and parents"
                subtitle={settings.testimonials_subtitle}
              />
            </Reveal>
            <Reveal delay={100}>
              <div className="mt-8">
                <h3 className="mb-4 text-center text-sm font-extrabold text-secondary">
                  Student Voices
                </h3>
                <TestimonialCarousel testimonials={studentTestimonials} />
              </div>
            </Reveal>
            {parentTestimonials.length > 0 && (
              <Reveal delay={200}>
                <div className="mt-12">
                  <h3 className="mb-4 text-center text-sm font-extrabold text-primary">
                    Parent Feedback
                  </h3>
                  <TestimonialCarousel testimonials={parentTestimonials} />
                </div>
              </Reveal>
            )}
          </div>
        </section>
      )}

      {/* 13. Student & Parent Portals */}
      <section className="py-14 lg:py-20">
        <div className="container-wide grid gap-6 md:grid-cols-2">
          <Reveal>
            <div className="flex flex-col justify-between rounded-2xl border bg-gradient-to-br from-blue-50 to-white p-7 shadow-sm">
              <div>
                <Badge variant="secondary" className="mb-3">For Enrolled Students</Badge>
                <h3 className="text-2xl font-extrabold text-primary">Student Learning Portal</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Access your timetable, attendance, assignments, online tests, results, saved study materials, and doubt desk with registered mobile OTP login.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/login">
                  <Button>
                    Student Login <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="outline">Apply for Admission</Button>
                </Link>
              </div>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="flex flex-col justify-between rounded-2xl border bg-gradient-to-br from-gold/10 to-white p-7 shadow-sm">
              <div>
                <Badge className="mb-3 bg-gold text-slate-950 hover:bg-gold">For Parents &amp; Guardians</Badge>
                <h3 className="text-2xl font-extrabold text-primary">Parent Progress Dashboard</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Track your child&apos;s daily attendance, mock test performance, fee status, upcoming exams, and direct teacher feedback using your registered guardian mobile.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/parent/login">
                  <Button variant="gold">
                    Parent Login <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 14. FAQs */}
      {faqs.length > 0 && (
        <section className="bg-muted/40 py-16 lg:py-24">
          <div className="container-wide max-w-3xl">
            <Reveal>
              <SectionHeading eyebrow="FAQs" title="Frequently asked questions" />
            </Reveal>
            <Reveal delay={100}>
              <Accordion type="single" collapsible className="mt-8">
                {faqs.map((f) => (
                  <AccordionItem key={f.id} value={f.id}>
                    <AccordionTrigger className="text-left text-base font-bold">
                      {f.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                      {f.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          </div>
        </section>
      )}

      {/* 15. Admission Enquiry Form + Contact */}
      <section id="enquiry" className="py-16 lg:py-24">
        <div className="container-wide grid grid-cols-1 gap-8 lg:grid-cols-5 lg:gap-10">
          <div className="min-w-0 lg:col-span-2">
            <Reveal>
              <SectionHeading
                align="left"
                eyebrow="Admissions & contact"
                title="Ready to start your journey with SSC?"
                subtitle="Fill in the enquiry form for a callback from our academic counsellor, batch details, and fee structure."
              />
            </Reveal>
            <Reveal delay={100}>
              <div className="mt-6 space-y-4 text-sm">
                <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
                  <div className="space-y-2">
                    <div>
                      <p className="font-bold text-foreground">Call / WhatsApp</p>
                      <a href={telHref} className="text-muted-foreground hover:text-primary">{phone}</a>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a href={telHref}>
                        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs font-bold">
                          <Phone className="h-3.5 w-3.5" /> Call
                        </Button>
                      </a>
                      <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                        <Button
                          size="sm"
                          className="h-8 gap-1.5 bg-[#25D366] text-xs font-bold text-white hover:bg-[#1fb858]"
                        >
                          <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
                        </Button>
                      </a>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
                  <div>
                    <p className="font-bold text-foreground">Email</p>
                    <a href={`mailto:${email}`} className="break-all text-muted-foreground hover:text-primary">{email}</a>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
                  <div>
                    <p className="font-bold text-foreground">Campus &amp; Hours</p>
                    <p className="text-muted-foreground">{address}</p>
                    <p className="mt-1 text-xs font-semibold text-secondary">{timings}</p>
                  </div>
                </div>
                <ul className="space-y-2 pt-2 text-xs text-muted-foreground">
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> Free academic counselling &amp; diagnostic interaction</li>
                  <li className="flex items-center gap-2"><Target className="h-4 w-4 text-success" /> Small batch allocation matched to student pace</li>
                </ul>
              </div>
            </Reveal>
          </div>
          <div className="min-w-0 lg:col-span-3">
            <Reveal delay={200}>
              <Card className="w-full">
                <CardContent className="p-5 sm:p-8">
                  <h3 className="text-lg font-extrabold text-primary">Admission Enquiry Form</h3>
                  <p className="mb-5 mt-1 text-sm text-muted-foreground">
                    Saved directly to our admissions desk — we usually respond within 24 hours.
                  </p>
                  <EnquiryForm sourcePage="homepage" />
                </CardContent>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <FinalCta settings={settings} />
    </PublicShell>
  );
}