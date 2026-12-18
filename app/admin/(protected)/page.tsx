'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getAdminToken } from '@/lib/admin-auth';
import { adminCrud } from '@/lib/admin-crud';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  FileText,
  GraduationCap,
  ClipboardCheck,
  FolderOpen,
  BookOpen,
  BookMarked,
  Layers,
  Loader2,
  UserCheck,
  Trophy,
} from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [recentEnquiries, setRecentEnquiries] = useState<any[]>([]);
  const [recentRegistrations, setRecentRegistrations] = useState<any[]>([]);
  const [recentTests, setRecentTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAdminToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    Promise.all([
      fetch('/api/admin-crud', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ operation: 'stats' }),
      }).then((r) => (r.ok ? r.json() : null)),
      adminCrud({
        operation: 'select',
        table: 'enquiries',
        data: { orderBy: 'created_at', ascending: false, limit: 5 },
      }),
    ])
      .then(([summaryJson, enquiries]) => {
        if (summaryJson?.stats) setStats(summaryJson.stats);
        if (summaryJson?.activity?.recentRegistrations) {
          setRecentRegistrations(summaryJson.activity.recentRegistrations);
        }
        if (summaryJson?.activity?.recentTestActivity) {
          setRecentTests(summaryJson.activity.recentTestActivity);
        }
        setRecentEnquiries(enquiries);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Total Students', value: stats.students ?? '—', icon: UserCheck, href: '/admin/students' },
    { label: 'Active Students', value: stats.active_students ?? '—', icon: UserCheck, href: '/admin/students' },
    { label: 'Classes / Courses', value: stats.courses ?? '—', icon: GraduationCap, href: '/admin/courses' },
    { label: 'Faculty Members', value: stats.faculty ?? '—', icon: Users, href: '/admin/faculty' },
    { label: 'PYQ Papers', value: stats.question_papers ?? '—', icon: FolderOpen, href: '/admin/question-papers' },
    { label: 'Study Materials', value: stats.study_materials ?? '—', icon: BookOpen, href: '/admin/study-materials' },
    { label: 'Ebooks', value: stats.ebooks ?? '—', icon: BookMarked, href: '/admin/ebooks' },
    { label: 'Test Series', value: stats.test_series ?? '—', icon: Layers, href: '/admin/tests' },
    { label: 'Tests', value: stats.tests ?? '—', icon: ClipboardCheck, href: '/admin/tests' },
    { label: 'Total Enquiries', value: stats.enquiries ?? '—', icon: FileText, href: '/admin/enquiries' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Dashboard Overview</h1>
        <p className="text-sm text-muted-foreground">Live institute metrics directly from PostgreSQL.</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {cards.map((c) => (
              <Link key={c.label} href={c.href}>
                <Card className="transition-shadow hover:shadow-card-hover">
                  <CardContent className="pt-5">
                    <c.icon className="h-5 w-5 text-secondary" />
                    <p className="mt-3 text-2xl font-extrabold">{c.value}</p>
                    <p className="text-xs font-semibold text-muted-foreground">{c.label}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold">Recent Enquiries</h2>
                  <Link href="/admin/enquiries" className="text-xs font-semibold text-secondary hover:underline">
                    Manage all
                  </Link>
                </div>
                {recentEnquiries.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">No enquiries yet.</p>
                ) : (
                  <div className="mt-3 divide-y">
                    {recentEnquiries.map((e: any) => (
                      <div key={e.id} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{e.student_name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {e.class_interested} · {e.mobile}
                          </p>
                        </div>
                        <Badge variant={e.status === 'New' ? 'default' : 'secondary'} className="shrink-0 text-[11px]">
                          {e.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold">Recent Registrations</h2>
                  <Link href="/admin/students" className="text-xs font-semibold text-secondary hover:underline">
                    Manage students
                  </Link>
                </div>
                {recentRegistrations.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">No students registered yet.</p>
                ) : (
                  <div className="mt-3 divide-y">
                    {recentRegistrations.map((s: any) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{s.full_name}</p>
                          <p className="truncate text-xs text-muted-foreground">{s.email}</p>
                        </div>
                        <Badge variant={s.status === 'active' ? 'default' : 'secondary'} className="shrink-0 text-[11px] capitalize">
                          {s.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-base font-extrabold">
                    <Trophy className="h-4 w-4 text-secondary" /> Recent Test Activity
                  </h2>
                  <Link href="/admin/tests" className="text-xs font-semibold text-secondary hover:underline">
                    Tests
                  </Link>
                </div>
                {recentTests.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">No test attempts yet.</p>
                ) : (
                  <div className="mt-3 divide-y">
                    {recentTests.map((a: any) => (
                      <div key={a.id} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{a.student_name}</p>
                          <p className="truncate text-xs text-muted-foreground">{a.test_title}</p>
                        </div>
                        <Badge variant="secondary" className="shrink-0 text-[11px]">
                          {a.status === 'submitted' ? `${a.score}/${a.total_marks}` : a.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
