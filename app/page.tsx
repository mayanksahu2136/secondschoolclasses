import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Laptop,
  LineChart,
  Megaphone,
  MonitorSmartphone,
  Trophy,
  Users,
  Users2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { Reveal } from '@/components/site/reveal';
import { AnimatedCounter } from '@/components/site/animated-counter';
import { TestimonialCarousel } from '@/components/site/testimonial-carousel';
import { FinalCta } from '@/components/site/final-cta';
import {
  getWebsiteSettings,
  getPublishedCourses,
  getPublishedFaculty,
  getPublishedTestimonials,
  getPublishedAchievements,
  getPublishedFaqs,
  getPublishedAnnouncements,
} from '@/lib/queries';
import type { Achievement, Announcement, Course, Faq, Faculty, Testimonial } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const WHY_US = [
  { icon: Users2, title: 'Experienced Teachers', text: 'Qualified educators who explain concepts patiently and thoroughly.' },
  { icon: BookOpen, title: 'Concept-Based Learning', text: 'Understanding before memorisation - fundamentals that last.' },
  { icon: ClipboardCheck, title: 'Regular Assessments', text: 'Weekly tests and evaluations that keep progress measurable.' },
  { icon: Users, title: 'Personal Attention', text: 'Small batches so every student is seen, heard and supported.' },
  { icon: FileText, title: 'Structured Study Material', text: 'Chapter notes, worksheets and practice sets designed for clarity.' },
  { icon: MonitorSmartphone, title: 'Doubt-Clearing Sessions', text: 'Dedicated time to resolve every question before moving ahead.' },
  { icon: LineChart, title: 'Performance Tracking', text: 'Reports shared with parents so improvement stays visible.' },
  { icon: Laptop, title: 'Student-Focused Learning', text: 'Flexible online and offline modes that fit real schedules.' },
];

const RESOURCES = [
  {
    icon: FileText,
    title: 'Previous Year Question Papers',
    text: 'Board and school exam papers organised by class, subject, board and year - preview and download.',
    href: '/previous-year-papers',
  },
  {
    icon: ClipboardCheck,
    title: 'Test Series',
    text: 'Online practice tests with timers, instant results and detailed answer analysis.',
    href: '/test-series',
  },
  {
    icon: BookOpen,
    title: 'Study Material',
    text: 'Chapter-wise notes, worksheets and revision sets for every core subject.',
    href: '/study-material',
  },
  {
    icon: GraduationCap,
    title: 'Ebooks',
    text: 'Digital handbooks and guides curated by our faculty for focused revision.',
    href: '/ebooks',
  },
];

function modeLabel(mode: Course['mode']) {
  if (mode === 'online') return 'Online';
  if (mode === 'offline') return 'Offline';
  return 'Online + Offline';
}

async function getHomeData() {
  const [settings, courses, faculty, testimonials, achievements, faqs, announcements] =
    await Promise.all([
      getWebsiteSettings(),
      getPublishedCourses(),
      getPublishedFaculty(),
      getPublishedTestimonials(),
      getPublishedAchievements(),
      getPublishedFaqs(),
      getPublishedAnnouncements(2),
    ]);
  return {
    settings,
    courses: courses as Course[],
    faculty: faculty as Faculty[],
    testimonials: testimonials as Testimonial[],
    achievements: achievements as Achievement[],
    faqs: faqs as Faq[],
    announcements: announcements as Announcement[],
  };
}

export default async function HomePage() {
  const { settings, courses, faculty, testimonials, achievements, faqs, announcements } =
    await getHomeData();

  const stats = [
    { label: 'Students Taught', value: Number(settings.stat_students || 0), icon: Users },
    { label: 'Expert Faculty', value: Number(settings.stat_faculty || 0), icon: GraduationCap },
    { label: 'Courses Available', value: Number(settings.stat_courses || 0), icon: BookOpen },
    { label: 'Years of Experience', value: Number(settings.stat_years || 0), icon: Trophy },
  ];

  const heroImage =
    settings.hero_image ||
    'https://images.pexels.com/photos/8617941/pexels-photo-8617941.jpeg?auto=compress&cs=tinysrgb&w=1600';
  const heroSecondaryImage =
    settings.hero_secondary_image ||
    'https://images.pexels.com/photos/5212340/pexels-photo-5212340.jpeg?auto=compress&cs=tinysrgb&w=1200';
  const aboutHomeImage =
    settings.about_home_image ||
    'https://images.pexels.com/photos/7396377/pexels-photo-7396377.jpeg?auto=compress&cs=tinysrgb&w=1200';

  return (
    <PublicShell initialSettings={settings}>
      {/* Live announcements banner */}
      {announcements.length > 0 && (
        <div className="border-b bg-secondary/10 py-2">
          <div className="container-wide flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs sm:text-[13px]">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-primary">
              <Megaphone className="h-3.5 w-3.5 text-secondary" />
              {announcements[0].title}:
            </span>
            <span className="text-muted-foreground">{announcements[0].body}</span>
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden bg-primary">
        <div className="absolute inset-0">
          <Image
            src={heroImage}
            alt="Students learning in a modern classroom"
            fill
            priority
            className="object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/95 to-primary/70" />
        </div>
        <div className="container-wide relative grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <Badge variant="outline" className="border-white/25 bg-white/10 text-white">
              {settings.hero_badge || 'Admissions Open - Limited Seats'}
            </Badge>
            <h1 className="mt-5 text-balance text-3xl font-extrabold leading-[1.15] text-white sm:text-5xl lg:text-[3.2rem]">
              {settings.hero_headline || 'Your Second School. Your First Step Towards Success.'}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              {settings.hero_subtext ||
                'Structured classes, expert guidance and quality learning resources for Class 6-12.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/classes">
                <Button size="lg" variant="outlineLight">
                  {settings.hero_primary_cta || 'Explore Our Classes'} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/contact?enquiry=true">
                <Button size="lg" variant="gold">
                  {settings.hero_secondary_cta || 'Enquire Now'}
                </Button>
              </Link>
            </div>
          </div>
          <div className="hidden lg:block">
            <div className="relative ml-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/20">
              <Image
                src={heroSecondaryImage}
                alt="Teacher conducting a lesson with engaged students"
                fill
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b bg-card">
        <div className="container-wide py-10 lg:py-12">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {stats.map((s) => (
              <Reveal key={s.label} className="text-center">
                <s.icon className="mx-auto h-6 w-6 text-secondary" />
                <p className="mt-2 text-2xl font-extrabold text-primary sm:text-4xl">
                  <AnimatedCounter value={s.value} suffix="+" />
                </p>
                <p className="mt-1 text-[13px] font-semibold text-muted-foreground">{s.label}</p>
              </Reveal>
            ))}
          </div>
          {settings.stats_note && (
            <p className="mt-6 text-center text-xs text-muted-foreground">{settings.stats_note}</p>
          )}
        </div>
      </section>

      {/* About */}
      <section className="py-14 lg:py-20">
        <div className="container-wide grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-card">
              <Image
                src={aboutHomeImage}
                alt="Students engaged in a classroom lesson"
                fill
                className="object-cover"
              />
            </div>
          </Reveal>
          <Reveal delay={100}>
            <SectionHeading
              align="left"
              eyebrow="About Us"
              title={settings.about_home_title || 'A second place where students are truly taught'}
              subtitle={settings.about_intro}
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border bg-card p-4">
                <p className="text-sm font-extrabold text-primary">Our Mission</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  {settings.about_mission}
                </p>
              </div>
              <div className="rounded-2xl border bg-card p-4">
                <p className="text-sm font-extrabold text-primary">Our Vision</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  {settings.about_vision}
                </p>
              </div>
            </div>
            <Link href="/about" className="mt-6 inline-block">
              <Button>
                Learn More <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Classes */}
      <section className="bg-muted/60 py-14 lg:py-20">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow={settings.classes_eyebrow || 'Our Classes'}
              title={settings.classes_title || 'Programmes for every stage of school'}
              subtitle={
                settings.classes_subtitle ||
                'Structured coaching across grades and subjects - in classroom, online and hybrid modes.'
              }
            />
          </Reveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.slice(0, 6).map((course, i) => (
              <Reveal key={course.id} delay={i * 60}>
                <Card className="group h-full overflow-hidden pt-0 transition-shadow hover:shadow-card-hover">
                  <div className="relative aspect-[16/9]">
                    {course.image_url ? (
                      <Image
                        src={course.image_url}
                        alt={course.title}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-primary/5">
                        <GraduationCap className="h-10 w-10 text-primary/40" />
                      </div>
                    )}
                    <Badge className="absolute left-3 top-3 bg-white/95 text-primary hover:bg-white/95">
                      {modeLabel(course.mode)}
                    </Badge>
                  </div>
                  <CardContent className="space-y-3">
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
                      {(course.subjects || []).length > 3 && (
                        <Badge variant="secondary" className="text-[11px] font-semibold">
                          +{(course.subjects || []).length - 3} more
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs font-medium text-muted-foreground">{course.grades}</p>
                    <div className="flex gap-2 pt-1">
                      <Link href={`/classes/${course.slug}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          View Details
                        </Button>
                      </Link>
                      <Link href={`/contact?enquiry=true&course=${course.slug}`} className="flex-1">
                        <Button size="sm" className="w-full">Enquire Now</Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </Reveal>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/classes">
              <Button variant="outline" size="lg">
                View All Classes <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="py-14 lg:py-20">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              eyebrow={settings.why_us_eyebrow || 'Why Choose Us?'}
              title={settings.why_us_title || 'Built around how students actually learn'}
            />
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_US.map((item, i) => (
              <Reveal key={item.title} delay={i * 50}>
                <div className="group h-full rounded-2xl border bg-card p-5 transition-all hover:-translate-y-1 hover:shadow-card-hover">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/10 text-secondary transition-colors group-hover:bg-secondary group-hover:text-white">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-extrabold">{item.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Learning resources */}
      <section className="bg-primary py-14 text-white lg:py-20">
        <div className="container-wide">
          <Reveal>
            <SectionHeading
              light
              eyebrow={settings.resources_eyebrow || 'Learning Resources'}
              title={settings.resources_title || 'Everything a student needs, in one place'}
            />
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {RESOURCES.map((r, i) => (
              <Reveal key={r.title} delay={i * 60}>
                <Link href={r.href} className="block h-full">
                  <div className="h-full rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm transition-all hover:-translate-y-1 hover:bg-white/10">
                    <r.icon className="h-8 w-8 text-gold" />
                    <h3 className="mt-4 text-[15px] font-extrabold">{r.title}</h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-white/70">{r.text}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-gold">
                      Explore Resources <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Achievements */}
      {achievements.length > 0 && (
        <section className="py-14 lg:py-20">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                eyebrow="Results & Achievements"
                title="Celebrating student milestones"
                subtitle={settings.achievements_subtitle || settings.stats_note}
              />
            </Reveal>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {achievements.map((a, i) => (
                <Reveal key={a.id} delay={i * 60}>
                  <Card className="h-full">
                    <CardContent className="flex gap-4">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-muted">
                        {a.photo_url ? (
                          <Image src={a.photo_url} alt={a.student_name || 'Student'} fill className="object-cover" />
                        ) : (
                          <Award className="absolute inset-0 m-auto h-7 w-7 text-primary/40" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[15px] font-extrabold">{a.student_name}</p>
                        <p className="text-xs font-semibold text-secondary">
                          {a.exam_name} - {a.class_label} ({a.session_label})
                        </p>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                          {a.details}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Faculty */}
      {faculty.length > 0 && (
        <section className="bg-muted/60 py-14 lg:py-20">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                eyebrow="Our Faculty"
                title="Teachers who make the difference"
                subtitle={
                  settings.faculty_subtitle ||
                  'Experienced educators dedicated to building strong concepts and confidence.'
                }
              />
            </Reveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {faculty.map((f, i) => (
                <Reveal key={f.id} delay={i * 60}>
                  <Card className="h-full overflow-hidden pt-0 text-center">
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
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="py-14 lg:py-20">
          <div className="container-wide">
            <Reveal>
              <SectionHeading
                eyebrow="Testimonials"
                title="What students and parents say"
                subtitle={settings.testimonials_subtitle}
              />
            </Reveal>
            <Reveal delay={100}>
              <TestimonialCarousel testimonials={testimonials} />
            </Reveal>
          </div>
        </section>
      )}

      {/* FAQs */}
      {faqs.length > 0 && (
        <section className="bg-muted/60 py-14 lg:py-20">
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

      <FinalCta settings={settings} />
    </PublicShell>
  );
}
