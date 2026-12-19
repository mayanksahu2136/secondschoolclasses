'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  UserCheck,
  GraduationCap,
  FileText,
  IndianRupee,
  CalendarClock,
  Images,
  MessageSquareMore,
  ClipboardCheck,
  HeartHandshake,
  UserCog,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getAdminToken } from '@/lib/admin-auth';

export default function ControlCenterDashboardPage() {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [batches, setBatches] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = getAdminToken();
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    fetch('/api/staff?section=overview', { headers, credentials: 'same-origin' })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j?.error || 'Could not load overview');
        setCounts(j.counts || {});
        setBatches(j.batches || []);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</div>;
  }
  if (!counts) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading control center analytics…
      </div>
    );
  }

  const kpis = [
    { label: 'Total Students', value: counts.students ?? 0, icon: UserCheck, href: '/ssc-control-center/students' },
    { label: 'Pending Approvals', value: counts.pending_students ?? 0, icon: Users, href: '/ssc-control-center/students' },
    { label: 'Registered Parents', value: counts.parents ?? 0, icon: HeartHandshake, href: '/ssc-control-center/parents' },
    { label: 'Active Teachers/Staff', value: counts.teachers ?? 0, icon: UserCog, href: '/ssc-control-center/staff' },
    { label: 'Active Batches', value: counts.batches ?? 0, icon: CalendarClock, href: '/ssc-control-center/batches' },
    { label: 'New Enquiries', value: counts.new_enquiries ?? 0, icon: FileText, href: '/ssc-control-center/enquiries' },
    { label: 'Open Doubts', value: counts.open_doubts ?? 0, icon: MessageSquareMore, href: '/ssc-control-center/academics' },
    { label: 'Test Submissions', value: counts.test_submissions ?? 0, icon: ClipboardCheck, href: '/ssc-control-center/tests' },
    { label: 'Active Hero Slides', value: counts.hero_slides ?? 0, icon: Images, href: '/ssc-control-center/hero-slides' },
    { label: 'Fees Collected', value: `₹${Number(counts.collected_fees || 0).toLocaleString('en-IN')}`, icon: IndianRupee, href: '/ssc-control-center/fees' },
    { label: 'Pending Fees', value: `₹${Number(counts.pending_fees || 0).toLocaleString('en-IN')}`, icon: IndianRupee, href: '/ssc-control-center/fees' },
    { label: 'Assignments', value: counts.assignments ?? 0, icon: GraduationCap, href: '/ssc-control-center/academics' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">Superadmin Dashboard</h1>
          <p className="text-sm text-muted-foreground">Live coaching operations backed directly by Neon PostgreSQL.</p>
        </div>
        <Link
          href="/ssc-control-center/reports"
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90"
        >
          Reports &amp; Backup <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href}>
            <Card className="h-full transition hover:-translate-y-0.5 hover:border-secondary/40 hover:shadow-md">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">{k.label}</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-foreground">{k.value}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                  <k.icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base font-extrabold">Active &amp; Upcoming Batches</CardTitle>
          <Link href="/ssc-control-center/batches" className="text-xs font-bold text-secondary hover:underline">
            Manage batches
          </Link>
        </CardHeader>
        <CardContent>
          {batches.length === 0 ? (
            <p className="text-sm text-muted-foreground">No batches created yet. Head to Batches &amp; Timetable to add your first batch.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="border-b text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Batch</th>
                    <th className="py-2 pr-4">Class</th>
                    <th className="py-2 pr-4">Mode</th>
                    <th className="py-2 pr-4">Teacher</th>
                    <th className="py-2">Students</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {batches.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 pr-4 font-bold">{b.name}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{b.class_label || '—'}</td>
                      <td className="py-2.5 pr-4 uppercase text-xs font-bold">{b.mode}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{b.teacher_name || 'Unassigned'}</td>
                      <td className="py-2.5 font-semibold">{b.student_count ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
