import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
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
  Laptop,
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
import { Reveal } from '@/components/site/reveal';
import { AnimatedCounter } from '@/components/site/animated-counter';
import { TestimonialCarousel } from '@/components/site/testimonial-carousel';
import { EnquiryForm } from '@/components/site/enquiry-form';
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
  alternates: { canonical: '/' },
};

const WHY_US = [
  { icon: Users2, title: 'Experienced Teachers', text: 'Qualified educators who explain every concept patiently and thoroughly.' },
  { icon: BookOpen, title: 'Concept-Based Learning', text: 'Deep fundamentals before rote memorisation so knowledge sticks for life.' },
  { icon: ClipboardCheck, title: 'Weekly Mock Tests', text: 'Timed chapter-wise and full-syllabus tests with instant evaluation.' },
  { icon: Users, title: 'Small Focused Batches', text: 'Personal mentoring so every student gets individual doubt resolution.' },
  { icon: FileText, title: 'Structured Notes & PYQs', text: 'Chapter notes, worksheets, ebooks, and solved board exam papers.' },
  { icon: MonitorSmartphone, title: 'Doubt-Solving Desk', text: 'Dedicated teacher interaction online and in-class for every query.' },
  { icon: LineChart, title: 'Parent Progress Portal', text: 'Real-time attendance, scores, and teacher feedback shared with parents.' },
  { icon: Laptop, title: 'Flexible Learning Modes', text: 'Offline classroom, live online, and hybrid batches designed around school hours.' },
];

const METHODOLOGY = [
  {
    step: '01',
    title: 'Concept Building',
    text: 'Interactive classroom lectures focused on textbook clarity, real-world examples, and exam weightage.',
  },
  {
    step: '02',
    title: 'Guided Practice',
    text: 'Daily practice sheets, NCERT & exemplar problem solving, and previous-year board question walkthroughs.',
  },
  {
    step: '03',
    title: 'Weekly Evaluation',
    text: 'Server-evaluated online and offline mock tests with negative marking, timing discipline, and rank analytics.',
  },
  {
    step: '04',
    title: 'Feedback & Mastery',
    text: 'Targeted doubt clearing, revision sprints, and transparent parent-teacher progress updates.',
  },
];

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

  const stats = [
    { label: 'Students Taught', value: Number(settings.stat_students || 500), icon: Users },
    { label: 'Expert Faculty', value: Number(settings.stat_faculty || 12), icon: GraduationCap },
    { label: 'Active Courses', value: Number(settings.stat_courses || courses.length || 6), icon: BookOpen },
    { label: 'Years of Excellence', value: Number(settings.stat_years || 8), icon: Trophy },
  ];

  const toppers = achievements.filter((a: any) => a.is_topper);
  const regularAchievements = achievements.filter((a: any) => !a.is_topper);
  const studentTestimonials = testimonials.filter((t: any) => (t.role || 'student') === 'student');
  const parentTestimonials = testimonials.filter((t: any) => t.role === 'parent');

  const aboutHomeImage =
    settings.about_home_image ||
    'https://images.pexels.com/photos/7396377/pexels-photo-7396377.jpeg?auto=compress&cs=tinysrgb&w=1200';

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
            badge_text: settings.hero_badge || 'Admissions Open · 2026–27 Session',
            cta_primary_label: settings.hero_primary_cta || 'Explore Courses',
            cta_primary_href: '/classes',
            cta_secondary_label: settings.hero_secondary_cta || 'Enquire Now',
            cta_secondary_href: '#enquiry',
            image_url:
              settings.hero_image ||
              'https://images.pexels.com/photos/8617941/pexels-photo-8617941.jpeg?auto=compress&cs=tinysrgb&w=1600',
            sort_order: 1,
            is_active: true,
          },
        ];

  const phone = settings.contact_phone || '+91 90000 00000';
  const email = settings.contact_email || 'info@secondschoolclasses.com';
  const address = settings.contact_address || 'Visit our campus for a free counselling session.';
  const timings = settings.contact_timings || 'Mon–Sat · 8:00 AM – 8:00 PM';

  return (
    <PublicShell initialSettings={settings}>
      {/* Live announcements ticker */}
      {announcements.length > 0 && (
        <div className="border-b bg-gradient-to-r from-primary via-secondary to-primary py-2 text-white">
          <div className="container-wide flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs sm:text-[13px]">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-300">
              <Megaphone className="h-3.5 w-3.5" />
              {announcements[0].title}:
            </span>
            <span className="text-white/90">{announcements[0].body}</span>
          </div>
        </div>
      )}

      {/* 1. Interactive Hero Slider (DB-driven, Superadmin-controlled) */}
      <HeroSlider slides={fallbackSlides} />

      {/* 2. Trust-building Statistics Strip */}
      <section className="relative z-20 border-b bg-card shadow-sm">
        <div className="container-wide py-9 lg:py-11">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {stats.map((s) => (
              <Reveal key={s.label} className="text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
                  <s.icon className="h-5 w-5" />
                </div>
                <p className="mt-2.5 text-2xl font-extrabold text-primary sm:text-4xl">
                  <AnimatedCounter value={s.value} suffix="+" />
                </p>
                <p className="mt-1 text-[13px] font-semibold text-muted-foreground">{s.label}</p>
              </Reveal>
            ))}
          </div>
          {settings.stats_note && (
            <p className="mt-5 text-center text-xs text-muted-foreground">{settings.stats_note}</p>
          )}
        </div>
      </section>

      {/* 3. About Second School Classes */}
      <section className="py-16 lg:py-20">
        <div className="container-wide grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <Reveal>
            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-xl ring-1 ring-border">
                <Image
                  src={aboutHomeImage}
                  alt="Students engaged in a classroom lesson at Second School Classes"
                  fill
                  className="object-cover"
                />
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-lg sm:absolute sm:-bottom-5 sm:-right-5 sm:mt-0 sm:max-w-[240px]">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-600">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-primary">Student &amp; Parent Sync</p>
                  <p className="text-xs text-muted-foreground">Attendance, scores &amp; feedback in one place</p>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <SectionHeading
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
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  {settings.about_mission ||
                    'Build lasting academic confidence through clarity, discipline, and personal guidance.'}
                </p>
              </div>
              <div className="rounded-2xl border bg-card p-4">
                <p className="text-sm font-extrabold text-primary">Our Vision</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  {settings.about_vision ||
                    'Empower every Class 6–12 student to excel in boards and competitive foundations.'}
                </p>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/about">
                <Button>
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
      <section className="bg-muted/50 py-16 lg:py-20">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow={settings.why_us_eyebrow || 'Why choose us'}
              title={settings.why_us_title || 'Built around how students actually excel'}
            />
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_US.map((item, i) => (
              <MotionFadeUp key={item.title} delay={i * 0.04}>
                <SpotlightCard className="h-full p-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/10 text-secondary transition-colors group-hover:bg-secondary group-hover:text-white">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-extrabold">{item.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{item.text}</p>
                </SpotlightCard>
              </MotionFadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Courses & Programmes */}
      <section className="py-16 lg:py-20">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow={settings.classes_eyebrow || 'Our classes'}
              title={settings.classes_title || 'Programmes for every stage of school'}
              subtitle={
                settings.classes_subtitle ||
                'Structured coaching across Class 6–12 in classroom, live online, and hybrid modes.'
              }
            />
          </Reveal>
          {courses.length > 0 ? (
            <div className="mt-10">
              <SplideCarousel perPage={3} label="Courses and programmes">
                {courses.slice(0, 9).map((course) => (
                  <Card key={course.id} className="group flex h-full flex-col overflow-hidden pt-0 transition-all hover:border-secondary/40 hover:shadow-xl">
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
                      <p className="line-clamp-2 text-[13.5px] leading-relaxed text-muted-foreground">
                        {course.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(course.subjects || []).slice(0, 3).map((s) => (
                          <Badge key={s} variant="secondary" className="text-[11px] font-semibold">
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
            </div>
          ) : (
            <div className="mt-10 rounded-2xl border border-dashed bg-card p-10 text-center">
              <GraduationCap className="mx-auto h-10 w-10 text-primary/40" />
              <p className="mt-3 text-base font-bold text-foreground">New session batches are being published</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Submit an enquiry below to get the latest Class 6–12 timetable and fee structure.
              </p>
            </div>
          )}
          <div className="mt-10 text-center">
            <Link href="/classes">
              <Button variant="outline" size="lg">
                View All Classes <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Upcoming Batches (DB-driven) */}
      {batches.length > 0 && (
        <section className="border-y bg-slate-950 py-14 text-white lg:py-16">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                light
                eyebrow="Upcoming batches"
                title="Join the next cohort"
                subtitle="Limited seat batches starting soon — book your counselling slot early."
              />
            </Reveal>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {batches.slice(0, 6).map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-sm transition hover:border-amber-400/50 hover:bg-white/10"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge className="bg-amber-400 text-slate-950 hover:bg-amber-400">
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
                      <Clock className="h-3.5 w-3.5 text-amber-400" />
                      {b.schedule_text}
                    </p>
                  )}
                  {b.start_date && (
                    <p className="mt-1.5 flex items-center gap-2 text-xs text-slate-300">
                      <CalendarDays className="h-3.5 w-3.5 text-amber-400" />
                      Starts {new Date(b.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  )}
                  <Link href="/register" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:underline">
                    Apply for this batch <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Teaching Methodology */}
      <section className="bg-muted/40 py-16 lg:py-20">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow="Teaching methodology"
              title="A proven 4-step learning cycle"
              subtitle="Consistent structure helps average learners become confident top performers."
            />
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {METHODOLOGY.map((m, i) => (
              <Reveal key={m.step} delay={i * 60}>
                <div className="relative h-full rounded-2xl border bg-card p-6 shadow-sm">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-white">
                    {m.step}
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-foreground">{m.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{m.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Free Study Resources, PYQs & Online Test Series */}
      <section className="bg-gradient-to-br from-primary via-slate-900 to-primary py-16 text-white lg:py-20">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              light
              eyebrow={settings.resources_eyebrow || 'Free learning hub'}
              title={settings.resources_title || 'Papers, Notes, Ebooks & Online Tests'}
              subtitle="Access curated academic resources anytime — online, structured, and exam-ready."
            />
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {RESOURCES.map((r, i) => (
              <Reveal key={r.title} delay={i * 50}>
                <Link href={r.href} className="block h-full">
                  <div className="flex h-full flex-col rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm transition-all hover:-translate-y-1 hover:border-amber-400/50 hover:bg-white/10">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                      <r.icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 text-base font-extrabold">{r.title}</h3>
                    <p className="mt-2 flex-1 text-[13px] leading-relaxed text-slate-300">{r.text}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-amber-300">
                      {r.cta} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Toppers Showcase & Student Achievements */}
      {achievements.length > 0 && (
        <section className="py-16 lg:py-20">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                eyebrow="Results & toppers"
                title="Celebrating excellence every year"
                subtitle={settings.achievements_subtitle || settings.stats_note}
              />
            </Reveal>
            {toppers.length > 0 && (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {toppers.map((a: any) => (
                  <Card key={a.id} className="overflow-hidden border-amber-300/60 bg-gradient-to-b from-amber-50/60 to-card">
                    <CardContent className="flex items-center gap-4 pt-6">
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-muted ring-2 ring-amber-400">
                        {a.photo_url ? (
                          <Image src={a.photo_url} alt={a.student_name || 'Topper'} fill className="object-cover" />
                        ) : (
                          <Trophy className="absolute inset-0 m-auto h-8 w-8 text-amber-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <Badge className="mb-1.5 bg-amber-400 text-slate-950 hover:bg-amber-400">
                          {a.score_label || 'Top Performer'}
                        </Badge>
                        <p className="truncate text-base font-extrabold">{a.student_name}</p>
                        <p className="text-xs font-semibold text-secondary">
                          {a.exam_name} · {a.class_label} ({a.session_label})
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            {regularAchievements.length > 0 && (
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {regularAchievements.map((a: any, i) => (
                  <Reveal key={a.id} delay={i * 50}>
                    <Card className="h-full">
                      <CardContent className="flex gap-4 pt-6">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                          {a.photo_url ? (
                            <Image src={a.photo_url} alt={a.student_name || 'Student'} fill className="object-cover" />
                          ) : (
                            <Award className="absolute inset-0 m-auto h-6 w-6 text-primary/40" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[15px] font-extrabold">{a.student_name}</p>
                          <p className="text-xs font-semibold text-secondary">
                            {a.exam_name} - {a.class_label} ({a.session_label})
                          </p>
                          <p className="mt-1 text-[13px] text-muted-foreground">{a.details}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 10. Faculty & Teachers */}
      {faculty.length > 0 && (
        <section className="bg-muted/50 py-16 lg:py-20">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                eyebrow="Our faculty"
                title="Dedicated mentors who care"
                subtitle={
                  settings.faculty_subtitle ||
                  'Experienced subject specialists committed to clarity, discipline, and student growth.'
                }
              />
            </Reveal>
            <div className="mt-10">
              <SplideCarousel perPage={4} label="Faculty members">
                {faculty.map((f) => (
                  <Card key={f.id} className="h-full overflow-hidden pt-0 text-center transition hover:shadow-lg">
                    <div className="relative aspect-square bg-muted">
                      {f.photo_url ? (
                        <Image src={f.photo_url} alt={f.name} fill className="object-cover" />
                      ) : (
                        <Users className="absolute inset-0 m-auto h-10 w-10 text-primary/30" />
                      )}
                    </div>
                    <CardContent className="pt-4">
                      <h3 className="text-[15px] font-extrabold">{f.name}</h3>
                      <p className="text-xs font-bold text-secondary">
                        {[f.designation, f.subject].filter(Boolean).join(' · ')}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[f.qualification, f.experience].filter(Boolean).join(' - ')}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </SplideCarousel>
            </div>
          </div>
        </section>
      )}

      {/* 11. Latest Announcements */}
      {announcements.length > 0 && (
        <section className="py-14 lg:py-16">
          <div className="container-wide">
            <SectionHeading eyebrow="Latest updates" title="Announcements & notices" />
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {announcements.map((a: any) => (
                <Card key={a.id} className="h-full border-l-4 border-l-secondary">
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
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 12. Student & Parent Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-muted/40 py-16 lg:py-20">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                eyebrow="Testimonials"
                title="Trusted by students and parents"
                subtitle={settings.testimonials_subtitle}
              />
            </Reveal>
            {studentTestimonials.length > 0 && (
              <div className="mt-8">
                <h3 className="mb-4 text-center text-sm font-extrabold uppercase tracking-wider text-secondary">
                  Student Voices
                </h3>
                <TestimonialCarousel testimonials={studentTestimonials} />
              </div>
            )}
            {parentTestimonials.length > 0 && (
              <div className="mt-12">
                <h3 className="mb-4 text-center text-sm font-extrabold uppercase tracking-wider text-primary">
                  Parent Feedback
                </h3>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {parentTestimonials.map((t: any) => (
                    <Card key={t.id} className="h-full">
                      <CardContent className="pt-6">
                        <div className="flex gap-0.5 text-amber-400">
                          {Array.from({ length: Number(t.rating || 5) }).map((_, idx) => (
                            <Star key={idx} className="h-4 w-4 fill-current" />
                          ))}
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">&ldquo;{t.quote}&rdquo;</p>
                        <p className="mt-4 text-sm font-extrabold text-foreground">{t.student_name}</p>
                        <p className="text-xs text-muted-foreground">Parent · {t.class_label}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 13. Student & Parent Digital Portals Strip */}
      <section className="py-14 lg:py-16">
        <div className="container-wide grid gap-6 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-3xl border bg-gradient-to-br from-blue-50 to-white p-7 shadow-sm">
            <div>
              <Badge variant="secondary" className="mb-3">For Enrolled Students</Badge>
              <h3 className="text-2xl font-extrabold text-primary">Student Learning Portal</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Access your timetable, attendance, assignments, online tests, results, saved study materials, and doubt desk with registered mobile OTP login.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/login">
                <Button>Student Login <ArrowRight className="h-4 w-4" /></Button>
              </Link>
              <Link href="/register">
                <Button variant="outline">Apply for Admission</Button>
              </Link>
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-3xl border bg-gradient-to-br from-amber-50 to-white p-7 shadow-sm">
            <div>
              <Badge className="mb-3 bg-amber-400 text-slate-950 hover:bg-amber-400">For Parents &amp; Guardians</Badge>
              <h3 className="text-2xl font-extrabold text-primary">Parent Progress Dashboard</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Track your child&apos;s daily attendance, mock test performance, fee status, upcoming exams, and direct teacher feedback using your registered guardian mobile.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/parent/login">
                <Button variant="gold">Parent Login <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 14. FAQs */}
      {faqs.length > 0 && (
        <section className="bg-muted/50 py-16 lg:py-20">
          <div className="container-wide max-w-3xl">
            <Reveal>
              <SectionHeading eyebrow="FAQs" title="Frequently asked questions" />
            </Reveal>
            <Reveal delay={100}>
              <Accordion type="single" collapsible className="mt-8">
                {faqs.map((f) => (
                  <AccordionItem key={f.id} value={f.id}>
                    <AccordionTrigger className="text-left text-[15px] font-bold">
                      {f.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-[14px] leading-relaxed text-muted-foreground">
                      {f.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          </div>
        </section>
      )}

      {/* 15. Admission Enquiry Form + Contact & Location */}
      <section id="enquiry" className="py-16 lg:py-20">
        <div className="container-wide grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <SectionHeading
              align="left"
              eyebrow="Admissions & contact"
              title="Ready to start your journey with SSC?"
              subtitle="Fill in the enquiry form for a callback from our academic counsellor, batch details, and fee structure."
            />
            <div className="mt-6 space-y-4 text-sm">
              <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
                <div>
                  <p className="font-bold text-foreground">Call / WhatsApp</p>
                  <a href={`tel:${phone.replace(/\s/g, '')}`} className="text-muted-foreground hover:text-primary">{phone}</a>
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
          </div>
          <Card className="lg:col-span-3">
            <CardContent className="p-6 sm:p-8">
              <h3 className="text-xl font-extrabold text-primary">Admission Enquiry Form</h3>
              <p className="mb-5 mt-1 text-sm text-muted-foreground">
                Saved directly to our admissions desk — we usually respond within 24 hours.
              </p>
              <EnquiryForm sourcePage="homepage" />
            </CardContent>
          </Card>
        </div>
      </section>
    </PublicShell>
  );
}
